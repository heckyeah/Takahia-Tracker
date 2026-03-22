import Link from "next/link";
import { createClient } from "@/lib/supabase/server";
import { formatDuration, distanceKm, formatPace } from "@/lib/geo";
import { formatRunDateTimeList } from "@/lib/format-run-date";
import type { RunRow } from "@/types/run";

export default async function RunsPage() {
  const supabase = await createClient();
  const { data: runs } = await supabase
    .from("runs")
    .select("*")
    .order("started_at", { ascending: false });

  const list = (runs ?? []) as RunRow[];

  return (
    <div className="flex flex-1 flex-col gap-4">
      <h1 className="text-2xl font-semibold tracking-tight">All runs</h1>
      {list.length === 0 ? (
        <p className="rounded-2xl border border-white/10 bg-white/[0.03] px-4 py-8 text-center text-zinc-500">
          No runs saved yet.
        </p>
      ) : (
        <ul className="flex flex-col gap-2">
          {list.map((r) => (
            <li key={r.id}>
              <Link
                href={`/runs/${r.id}`}
                className="block rounded-2xl border border-white/10 bg-white/[0.03] px-4 py-4 transition hover:border-white/20"
              >
                <p className="font-medium">
                  {formatRunDateTimeList(r.started_at)}
                </p>
                <div className="mt-2 grid grid-cols-2 gap-2 text-sm text-zinc-400 sm:grid-cols-4">
                  <span>{distanceKm(Number(r.distance_meters))} km</span>
                  <span>{formatDuration(r.duration_seconds)}</span>
                  <span>{formatPace(r.average_pace_seconds_per_km)}</span>
                  <span>{Math.round(Number(r.elevation_gain_meters))} m ↑</span>
                </div>
              </Link>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
