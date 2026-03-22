import Link from "next/link";
import { createClient } from "@/lib/supabase/server";
import { formatDuration, distanceKm, formatPace } from "@/lib/geo";
import { formatRunDateTimeMedium } from "@/lib/format-run-date";
import type { RunRow } from "@/types/run";
import { LogoutButton } from "@/components/LogoutButton";

export default async function HomePage() {
  const supabase = await createClient();
  const { data: runs } = await supabase
    .from("runs")
    .select("*")
    .order("started_at", { ascending: false })
    .limit(5);

  const list = (runs ?? []) as RunRow[];

  return (
    <div className="flex flex-1 flex-col gap-8">
      <header className="flex items-start justify-between gap-4">
        <div>
          <p className="text-sm uppercase tracking-[0.2em] text-zinc-500">
            Takahia
          </p>
          <h1 className="mt-1 text-3xl font-semibold tracking-tight">
            Ready to run
          </h1>
        </div>
        <LogoutButton />
      </header>

      <Link
        href="/run"
        className="flex items-center justify-center rounded-full bg-[#ff5c33] py-4 text-center text-lg font-semibold text-black transition hover:bg-[#ff784f]"
      >
        Start a run
      </Link>

      <section>
        <h2 className="mb-3 text-sm font-medium uppercase tracking-wider text-zinc-500">
          Recent runs
        </h2>
        {list.length === 0 ? (
          <p className="rounded-2xl border border-white/10 bg-white/[0.03] px-4 py-8 text-center text-zinc-500">
            No runs yet. Tap Start a run to record your first session.
          </p>
        ) : (
          <ul className="flex flex-col gap-2">
            {list.map((r) => (
              <li key={r.id}>
                <Link
                  href={`/runs/${r.id}`}
                  className="flex items-center justify-between rounded-2xl border border-white/10 bg-white/[0.03] px-4 py-3 transition hover:border-white/20"
                >
                  <div>
                    <p className="font-medium">
                      {formatRunDateTimeMedium(r.started_at)}
                    </p>
                    <p className="text-sm text-zinc-500">
                      {distanceKm(Number(r.distance_meters))} km ·{" "}
                      {formatDuration(r.duration_seconds)} ·{" "}
                      {formatPace(r.average_pace_seconds_per_km)}
                    </p>
                  </div>
                  <span className="text-zinc-600" aria-hidden>
                    →
                  </span>
                </Link>
              </li>
            ))}
          </ul>
        )}
      </section>
    </div>
  );
}
