const R = 6371000;

export function haversineMeters(
  a: { lat: number; lng: number },
  b: { lat: number; lng: number },
): number {
  const φ1 = (a.lat * Math.PI) / 180;
  const φ2 = (b.lat * Math.PI) / 180;
  const Δφ = ((b.lat - a.lat) * Math.PI) / 180;
  const Δλ = ((b.lng - a.lng) * Math.PI) / 180;

  const s =
    Math.sin(Δφ / 2) * Math.sin(Δφ / 2) +
    Math.cos(φ1) * Math.cos(φ2) * Math.sin(Δλ / 2) * Math.sin(Δλ / 2);
  const c = 2 * Math.atan2(Math.sqrt(s), Math.sqrt(1 - s));

  return R * c;
}

/** Moving average for altitude smoothing */
export function smoothAltitude(values: number[], window = 5): number[] {
  if (values.length === 0) return [];
  const half = Math.floor(window / 2);
  const out: number[] = [];
  for (let i = 0; i < values.length; i++) {
    let sum = 0;
    let count = 0;
    for (let j = Math.max(0, i - half); j <= Math.min(values.length - 1, i + half); j++) {
      sum += values[j];
      count++;
    }
    out.push(sum / count);
  }
  return out;
}

/** Sum positive vertical deltas above threshold (meters) */
export function elevationGainMeters(altitudes: number[], threshold = 2): number {
  if (altitudes.length < 2) return 0;
  const smoothed = smoothAltitude(altitudes, 5);
  let gain = 0;
  for (let i = 1; i < smoothed.length; i++) {
    const d = smoothed[i] - smoothed[i - 1];
    if (d > threshold) gain += d;
  }
  return Math.round(gain);
}

export function formatDuration(totalSeconds: number): string {
  const s = Math.max(0, Math.floor(totalSeconds));
  const h = Math.floor(s / 3600);
  const m = Math.floor((s % 3600) / 60);
  const sec = s % 60;
  if (h > 0) return `${h}:${m.toString().padStart(2, "0")}:${sec.toString().padStart(2, "0")}`;
  return `${m}:${sec.toString().padStart(2, "0")}`;
}

/** seconds per km — returns null if distance too small */
export function paceSecondsPerKm(
  durationSeconds: number,
  distanceMeters: number,
): number | null {
  if (distanceMeters < 10) return null;
  const km = distanceMeters / 1000;
  return durationSeconds / km;
}

export function formatPace(secondsPerKm: number | null): string {
  if (secondsPerKm == null || !Number.isFinite(secondsPerKm)) return "—";
  const m = Math.floor(secondsPerKm / 60);
  const s = Math.floor(secondsPerKm % 60);
  return `${m}:${s.toString().padStart(2, "0")} /km`;
}

export function distanceKm(meters: number): string {
  return (meters / 1000).toFixed(2);
}
