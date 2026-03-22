"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import dynamic from "next/dynamic";
import { useRouter } from "next/navigation";
import {
  distanceKm,
  elevationGainMeters,
  formatDuration,
  formatPace,
  haversineMeters,
  paceSecondsPerKm,
} from "@/lib/geo";
import { createClient } from "@/lib/supabase/client";
import { useCadenceEstimate } from "@/hooks/useCadenceEstimate";
import {
  geolocationErrorMessage,
  isGeolocationSupported,
  isLocationContextOk,
} from "@/lib/geolocation";
import type { RunRoute, TrackPoint } from "@/types/run";

/** Minimum time between recorded points (ms) — avoids duplicate fixes without blocking updates. */
const MIN_POINT_INTERVAL_MS = 700;

const RunMap = dynamic(
  () => import("@/components/RunMap").then((m) => m.RunMap),
  {
    ssr: false,
    loading: () => (
      <div className="flex h-full min-h-[200px] items-center justify-center rounded-2xl border border-white/10 bg-[#111]">
        <p className="text-sm text-zinc-500">Loading map…</p>
      </div>
    ),
  },
);

export function ActiveRunClient() {
  const router = useRouter();
  const [phase, setPhase] = useState<"idle" | "running" | "saving">("idle");
  const [points, setPoints] = useState<TrackPoint[]>([]);
  const [startedAt, setStartedAt] = useState<number | null>(null);
  const [elapsedSeconds, setElapsedSeconds] = useState(0);
  const [error, setError] = useState<string | null>(null);
  const [geoError, setGeoError] = useState<string | null>(null);
  const [gpsHint, setGpsHint] = useState<string | null>(null);
  const watchIdRef = useRef<number | null>(null);
  const pollRef = useRef<ReturnType<typeof setInterval> | null>(null);
  const cadenceLive = useCadenceEstimate(phase === "running");
  const cadenceSamplesRef = useRef<number[]>([]);

  useEffect(() => {
    if (phase !== "running" || cadenceLive == null) return;
    cadenceSamplesRef.current.push(cadenceLive);
  }, [cadenceLive, phase]);

  useEffect(() => {
    if (phase !== "running" || !startedAt) return;
    const tick = () => {
      setElapsedSeconds(
        Math.max(0, Math.floor((Date.now() - startedAt) / 1000)),
      );
    };
    tick();
    const t = setInterval(tick, 1000);
    return () => clearInterval(t);
  }, [phase, startedAt]);

  const distanceMeters = useMemo(() => {
    if (points.length < 2) return 0;
    let d = 0;
    for (let i = 1; i < points.length; i++) {
      const a = points[i - 1]!;
      const b = points[i]!;
      d += haversineMeters(
        { lat: a.lat, lng: a.lng },
        { lat: b.lat, lng: b.lng },
      );
    }
    return d;
  }, [points]);

  const durationSeconds =
    phase === "running" || phase === "saving" ? elapsedSeconds : 0;

  const altitudes = useMemo(
    () =>
      points
        .map((p) => p.altitude)
        .filter((a): a is number => a != null && Number.isFinite(a)),
    [points],
  );

  const elevGain = useMemo(
    () => elevationGainMeters(altitudes),
    [altitudes],
  );

  const pace = useMemo(
    () => paceSecondsPerKm(durationSeconds, distanceMeters),
    [durationSeconds, distanceMeters],
  );

  const coordinates = useMemo(
    () => points.map((p) => [p.lng, p.lat] as number[]),
    [points],
  );

  const clearWatch = useCallback(() => {
    if (watchIdRef.current != null && navigator.geolocation) {
      navigator.geolocation.clearWatch(watchIdRef.current);
      watchIdRef.current = null;
    }
    if (pollRef.current != null) {
      clearInterval(pollRef.current);
      pollRef.current = null;
    }
  }, []);

  const appendPosition = useCallback((pos: GeolocationPosition) => {
    const { longitude, latitude, altitude } = pos.coords;
    setGeoError(null);
    setGpsHint(null);
    setPoints((prev) => {
      const t = Date.now();
      const next: TrackPoint = {
        lng: longitude,
        lat: latitude,
        altitude:
          altitude != null && Number.isFinite(altitude) ? altitude : null,
        t,
      };
      if (prev.length > 0) {
        const last = prev[prev.length - 1]!;
        if (t - last.t < MIN_POINT_INTERVAL_MS) return prev;
      }
      return [...prev, next];
    });
  }, []);

  const startRun = useCallback(() => {
    setError(null);
    setGeoError(null);
    setGpsHint(null);
    setPoints([]);
    cadenceSamplesRef.current = [];
    setElapsedSeconds(0);
    const start = Date.now();
    setStartedAt(start);
    setPhase("running");

    if (!isGeolocationSupported()) {
      setGeoError("Geolocation is not supported in this browser.");
      setPhase("idle");
      setStartedAt(null);
      return;
    }

    if (!isLocationContextOk()) {
      setGeoError(
        "Location only works on HTTPS or localhost. Open the app via https:// or http://localhost, not a plain IP address over HTTP.",
      );
      setPhase("idle");
      setStartedAt(null);
      return;
    }

    setGpsHint("Getting a GPS fix… stay outdoors or near a window.");

    const watchOptions: PositionOptions = {
      enableHighAccuracy: true,
      // Allow a slightly stale fix so weak GPS / desktop can still update.
      maximumAge: 10_000,
    };

    watchIdRef.current = navigator.geolocation.watchPosition(
      (pos) => {
        appendPosition(pos);
      },
      (err) => {
        setGeoError(geolocationErrorMessage(err.code));
      },
      watchOptions,
    );

    // Prime first position quickly; watch alone can be slow on some browsers.
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        appendPosition(pos);
      },
      () => {
        // Non-fatal: watch + polling may still work (e.g. some desktops).
        setGpsHint(
          "First fix is slow — keep waiting, or try moving near a window.",
        );
      },
      {
        enableHighAccuracy: true,
        maximumAge: 60_000,
        timeout: 45_000,
      },
    );

    // Backup samples if watch is quiet (common on desktop / weak GPS).
    let pollCount = 0;
    pollRef.current = setInterval(() => {
      pollCount += 1;
      if (pollCount > 24) {
        if (pollRef.current) clearInterval(pollRef.current);
        pollRef.current = null;
        return;
      }
      navigator.geolocation.getCurrentPosition(
        (pos) => {
          appendPosition(pos);
        },
        () => {
          /* ignore — watch may still work */
        },
        {
          enableHighAccuracy: true,
          maximumAge: 15_000,
          timeout: 25_000,
        },
      );
    }, 5000);
  }, [appendPosition]);

  const stopAndSave = useCallback(async () => {
    if (!startedAt || points.length < 2) {
      setError("Need at least two GPS points to save a run.");
      clearWatch();
      setPhase("idle");
      setStartedAt(null);
      setElapsedSeconds(0);
      return;
    }

    clearWatch();
    setPhase("saving");
    setError(null);

    const endedAt = Date.now();
    const duration = Math.max(
      0,
      Math.floor((endedAt - startedAt) / 1000),
    );
    const dist = distanceMeters;
    const paceVal = paceSecondsPerKm(duration, dist);
    const samples = cadenceSamplesRef.current;
    const avgCadenceVal =
      samples.length > 0
        ? Math.round(
            samples.reduce((a, b) => a + b, 0) / samples.length,
          )
        : null;
    const route: RunRoute = {
      type: "LineString",
      coordinates: points.map((p) => [p.lng, p.lat]),
    };

    const supabase = createClient();
    const {
      data: { user },
    } = await supabase.auth.getUser();
    if (!user) {
      setError("Not signed in.");
      setPhase("idle");
      setStartedAt(null);
      setElapsedSeconds(0);
      return;
    }

    const { data, error: insertError } = await supabase
      .from("runs")
      .insert({
        user_id: user.id,
        started_at: new Date(startedAt).toISOString(),
        ended_at: new Date(endedAt).toISOString(),
        duration_seconds: duration,
        distance_meters: Math.round(dist * 100) / 100,
        average_pace_seconds_per_km: paceVal,
        elevation_gain_meters: elevGain,
        average_cadence: avgCadenceVal,
        route,
      })
      .select("id")
      .single();

    if (insertError) {
      setError(insertError.message);
      setPhase("idle");
      setStartedAt(null);
      setElapsedSeconds(0);
      return;
    }

    setPhase("idle");
    setStartedAt(null);
    setElapsedSeconds(0);
    setPoints([]);
    cadenceSamplesRef.current = [];
    router.push(`/runs/${data.id}`);
  }, [
    startedAt,
    points,
    distanceMeters,
    clearWatch,
    elevGain,
    router,
  ]);

  const cancelRun = useCallback(() => {
    clearWatch();
    setPhase("idle");
    setStartedAt(null);
    setElapsedSeconds(0);
    setPoints([]);
    cadenceSamplesRef.current = [];
    setGeoError(null);
    setGpsHint(null);
    setError(null);
  }, [clearWatch]);

  useEffect(() => {
    return () => clearWatch();
  }, [clearWatch]);

  return (
    <div className="flex flex-1 flex-col gap-4">
      <div className="h-[min(45vh,360px)] w-full shrink-0">
        <RunMap
          coordinates={coordinates}
          followLatest={phase === "running"}
          className="h-full w-full rounded-2xl border border-white/10"
        />
      </div>

      <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
        <Stat label="Time" value={formatDuration(durationSeconds)} large />
        <Stat
          label="Distance"
          value={`${distanceKm(distanceMeters)} km`}
          large
        />
        <Stat label="Avg pace" value={formatPace(pace)} />
        <Stat label="Elev gain" value={`${elevGain} m`} />
        <Stat
          label="Cadence"
          value={
            phase === "running" && cadenceLive != null
              ? `${cadenceLive} spm`
              : "—"
          }
        />
        <Stat label="GPS points" value={String(points.length)} />
      </div>

      {phase === "running" && points.length === 0 && !geoError && gpsHint && (
        <p className="rounded-xl border border-amber-500/30 bg-amber-500/10 px-4 py-3 text-sm text-amber-100">
          {gpsHint}
        </p>
      )}

      {(error || geoError) && (
        <p className="rounded-xl border border-red-500/40 bg-red-500/10 px-4 py-3 text-sm text-red-200">
          {error || geoError}
        </p>
      )}

      <div className="mt-auto flex flex-col gap-3 sm:flex-row">
        {phase === "idle" && (
          <button
            type="button"
            onClick={startRun}
            className="flex-1 rounded-full bg-[#ff5c33] py-4 text-center text-lg font-semibold text-black transition hover:bg-[#ff784f]"
          >
            Start run
          </button>
        )}
        {phase === "running" && (
          <>
            <button
              type="button"
              onClick={stopAndSave}
              className="flex-1 rounded-full bg-white py-4 text-lg font-semibold text-black transition hover:bg-zinc-200"
            >
              Finish & save
            </button>
            <button
              type="button"
              onClick={cancelRun}
              className="rounded-full border border-white/20 px-6 py-4 text-zinc-400 transition hover:bg-white/5"
            >
              Discard
            </button>
          </>
        )}
        {phase === "saving" && (
          <p className="w-full py-4 text-center text-zinc-400">Saving run…</p>
        )}
      </div>
    </div>
  );
}

function Stat({
  label,
  value,
  large,
}: {
  label: string;
  value: string;
  large?: boolean;
}) {
  return (
    <div className="rounded-2xl border border-white/10 bg-white/[0.03] px-4 py-3">
      <p className="text-xs uppercase tracking-wider text-zinc-500">{label}</p>
      <p
        className={`font-mono text-zinc-100 ${large ? "text-2xl font-semibold" : "text-lg"}`}
      >
        {value}
      </p>
    </div>
  );
}
