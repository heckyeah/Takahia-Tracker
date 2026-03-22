import type { RunRow } from "@/types/run";

export type Period = "week" | "month" | "year";

export type Bucket = {
  key: string;
  label: string;
  distanceKm: number;
  durationSeconds: number;
  count: number;
};

function weekMonday(d: Date): Date {
  const t = new Date(Date.UTC(d.getUTCFullYear(), d.getUTCMonth(), d.getUTCDate()));
  const day = t.getUTCDay() || 7;
  if (day !== 1) t.setUTCDate(t.getUTCDate() - (day - 1));
  t.setUTCHours(0, 0, 0, 0);
  return t;
}

export function aggregateRuns(
  runs: RunRow[],
  period: Period,
): {
  buckets: Bucket[];
  totals: { distanceKm: number; durationSeconds: number; count: number };
} {
  const totals = {
    distanceKm: runs.reduce((s, r) => s + Number(r.distance_meters) / 1000, 0),
    durationSeconds: runs.reduce((s, r) => s + r.duration_seconds, 0),
    count: runs.length,
  };

  const map = new Map<string, Bucket>();

  for (const r of runs) {
    const t = new Date(r.started_at);
    let key: string;
    let label: string;

    if (period === "week") {
      const mon = weekMonday(t);
      key = mon.toISOString().slice(0, 10);
      label = mon.toLocaleDateString(undefined, {
        month: "short",
        day: "numeric",
        timeZone: "UTC",
      });
    } else if (period === "month") {
      key = `${t.getUTCFullYear()}-${String(t.getUTCMonth() + 1).padStart(2, "0")}`;
      label = t.toLocaleString("en", { month: "short", year: "numeric", timeZone: "UTC" });
    } else {
      key = String(t.getUTCFullYear());
      label = String(t.getUTCFullYear());
    }

    const km = Number(r.distance_meters) / 1000;
    const prev = map.get(key);
    if (prev) {
      prev.distanceKm += km;
      prev.durationSeconds += r.duration_seconds;
      prev.count += 1;
    } else {
      map.set(key, {
        key,
        label,
        distanceKm: km,
        durationSeconds: r.duration_seconds,
        count: 1,
      });
    }
  }

  const buckets = Array.from(map.values()).sort((a, b) =>
    a.key.localeCompare(b.key),
  );

  return { buckets, totals };
}
