"use client";

import { useEffect, useRef, useState } from "react";

/**
 * Best-effort cadence (steps/min) from DeviceMotion peaks.
 * Often unavailable or noisy on web; returns null when not supported.
 */
export function useCadenceEstimate(active: boolean) {
  const [cadence, setCadence] = useState<number | null>(null);
  const peaksRef = useRef<number[]>([]);
  const lastPeakRef = useRef(0);

  useEffect(() => {
    if (!active || typeof window === "undefined") return;

    const onMotion = (e: DeviceMotionEvent) => {
      const acc = e.accelerationIncludingGravity;
      if (acc?.x == null || acc.y == null || acc.z == null) return;
      const mag = Math.sqrt(acc.x * acc.x + acc.y * acc.y + acc.z * acc.z);
      const now = Date.now();
      if (mag > 11.5 && now - lastPeakRef.current > 240) {
        lastPeakRef.current = now;
        peaksRef.current.push(now);
      }
      const cutoff = now - 60_000;
      peaksRef.current = peaksRef.current.filter((t) => t >= cutoff);
      const spm = peaksRef.current.length;
      setCadence(spm > 0 ? spm : null);
    };

    let cancelled = false;

    const start = async () => {
      try {
        const DME = DeviceMotionEvent as unknown as {
          requestPermission?: () => Promise<PermissionState>;
        };
        if (typeof DME.requestPermission === "function") {
          const p = await DME.requestPermission();
          if (p !== "granted" || cancelled) return;
        }
        window.addEventListener("devicemotion", onMotion, true);
      } catch {
        setCadence(null);
      }
    };

    void start();

    return () => {
      cancelled = true;
      window.removeEventListener("devicemotion", onMotion, true);
      peaksRef.current = [];
      lastPeakRef.current = 0;
      setCadence(null);
    };
  }, [active]);

  return cadence;
}
