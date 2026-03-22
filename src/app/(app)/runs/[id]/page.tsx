import Link from "next/link";
import { notFound } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { formatDuration, distanceKm, formatPace } from "@/lib/geo";
import { formatRunDateTimeLong } from "@/lib/format-run-date";
import type { RunRow } from "@/types/run";
import { RunDetailMap } from "@/components/RunDetailMap";

type Props = { params: Promise<{ id: string }> };

export default async function RunDetailPage({ params }: Props) {
  const { id } = await params;
  const supabase = await createClient();
  const { data: run, error } = await supabase
    .from("runs")
    .select("*")
    .eq("id", id)
    .maybeSingle();

  if (error || !run) notFound();

  const r = run as RunRow;
  const coords = r.route.coordinates ?? [];

  return (
    <div className="flex flex-1 flex-col gap-6">
      <Link
        href="/runs"
        className="text-sm text-zinc-500 transition hover:text-zinc-300"
      >
        ← All runs
      </Link>

      <div>
        <h1 className="text-2xl font-semibold tracking-tight">Run details</h1>
        <p className="mt-1 text-sm text-zinc-500">
          Started{" "}
          {formatRunDateTimeLong(r.started_at)}
        </p>
        <p className="text-sm text-zinc-500">
          Ended{" "}
          {formatRunDateTimeLong(r.ended_at)}
        </p>
      </div>

      <div className="h-[min(50vh,420px)] w-full">
        <RunDetailMap coordinates={coords} />
      </div>

      <div className="grid grid-cols-2 gap-3 sm:grid-cols-3">
        <Detail label="Distance" value={`${distanceKm(Number(r.distance_meters))} km`} />
        <Detail label="Duration" value={formatDuration(r.duration_seconds)} />
        <Detail label="Avg pace" value={formatPace(r.average_pace_seconds_per_km)} />
        <Detail
          label="Elevation gain"
          value={`${Math.round(Number(r.elevation_gain_meters))} m`}
        />
        <Detail
          label="Cadence"
          value={
            r.average_cadence != null
              ? `${Math.round(Number(r.average_cadence))} spm`
              : "—"
          }
        />
      </div>
    </div>
  );
}

function Detail({ label, value }: { label: string; value: string }) {
  return (
    <div className="rounded-2xl border border-white/10 bg-white/[0.03] px-4 py-3">
      <p className="text-xs uppercase tracking-wider text-zinc-500">{label}</p>
      <p className="mt-1 font-mono text-lg text-zinc-100">{value}</p>
    </div>
  );
}
