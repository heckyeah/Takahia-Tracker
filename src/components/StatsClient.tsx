"use client";

import { useMemo, useState } from "react";
import {
  Bar,
  BarChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import type { RunRow } from "@/types/run";
import { aggregateRuns, type Period } from "@/lib/stats";
import { formatDuration } from "@/lib/geo";

const tabs: { id: Period; label: string }[] = [
  { id: "week", label: "Weekly" },
  { id: "month", label: "Monthly" },
  { id: "year", label: "Yearly" },
];

function periodTotals(
  runs: RunRow[],
  kind: "week" | "month" | "year",
): { distanceKm: number; durationSeconds: number; count: number } {
  const now = new Date();
  const start = new Date(now);

  if (kind === "week") {
    const day = start.getDay() || 7;
    if (day !== 1) start.setDate(start.getDate() - (day - 1));
    start.setHours(0, 0, 0, 0);
  } else if (kind === "month") {
    start.setDate(1);
    start.setHours(0, 0, 0, 0);
  } else {
    start.setMonth(0, 1);
    start.setHours(0, 0, 0, 0);
  }

  const filtered = runs.filter(
    (r) => new Date(r.started_at).getTime() >= start.getTime(),
  );
  return {
    distanceKm: filtered.reduce((s, r) => s + Number(r.distance_meters) / 1000, 0),
    durationSeconds: filtered.reduce((s, r) => s + r.duration_seconds, 0),
    count: filtered.length,
  };
}

export function StatsClient({ runs }: { runs: RunRow[] }) {
  const [period, setPeriod] = useState<Period>("month");
  const { buckets, totals } = useMemo(
    () => aggregateRuns(runs, period),
    [runs, period],
  );

  const thisWeek = useMemo(() => periodTotals(runs, "week"), [runs]);
  const thisMonth = useMemo(() => periodTotals(runs, "month"), [runs]);
  const thisYear = useMemo(() => periodTotals(runs, "year"), [runs]);

  const chartData = buckets.map((b) => ({
    name: b.label,
    km: Math.round(b.distanceKm * 100) / 100,
  }));

  return (
    <div className="flex flex-1 flex-col gap-6">
      <div>
        <h1 className="text-2xl font-semibold tracking-tight">Statistics</h1>
        <p className="mt-1 text-sm text-zinc-500">
          Totals and trends from your saved runs.
        </p>
      </div>

      <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
        <SummaryCard
          title="This week"
          km={thisWeek.distanceKm}
          dur={thisWeek.durationSeconds}
          count={thisWeek.count}
        />
        <SummaryCard
          title="This month"
          km={thisMonth.distanceKm}
          dur={thisMonth.durationSeconds}
          count={thisMonth.count}
        />
        <SummaryCard
          title="This year"
          km={thisYear.distanceKm}
          dur={thisYear.durationSeconds}
          count={thisYear.count}
        />
      </div>

      <div className="rounded-2xl border border-white/10 bg-white/[0.03] p-4">
        <p className="text-xs uppercase tracking-wider text-zinc-500">
          All-time
        </p>
        <div className="mt-2 grid grid-cols-3 gap-2 text-center">
          <div>
            <p className="text-2xl font-semibold text-zinc-100">
              {(Math.round(totals.distanceKm * 100) / 100).toFixed(2)} km
            </p>
            <p className="text-xs text-zinc-500">Distance</p>
          </div>
          <div>
            <p className="text-2xl font-semibold text-zinc-100">
              {formatDuration(totals.durationSeconds)}
            </p>
            <p className="text-xs text-zinc-500">Time</p>
          </div>
          <div>
            <p className="text-2xl font-semibold text-zinc-100">
              {totals.count}
            </p>
            <p className="text-xs text-zinc-500">Runs</p>
          </div>
        </div>
      </div>

      <div className="flex gap-2 rounded-full border border-white/10 bg-black/40 p-1">
        {tabs.map((t) => (
          <button
            key={t.id}
            type="button"
            onClick={() => setPeriod(t.id)}
            className={`flex-1 rounded-full px-4 py-2 text-sm font-medium transition ${
              period === t.id
                ? "bg-[#ff5c33] text-black"
                : "text-zinc-400 hover:text-zinc-200"
            }`}
          >
            {t.label}
          </button>
        ))}
      </div>

      {chartData.length === 0 ? (
        <p className="rounded-2xl border border-white/10 px-4 py-8 text-center text-zinc-500">
          Complete a run to see charts here.
        </p>
      ) : (
        <div className="h-72 w-full min-w-0 rounded-2xl border border-white/10 bg-[#0f0f0f] p-2">
          <ResponsiveContainer width="100%" height="100%">
            <BarChart data={chartData} margin={{ top: 8, right: 8, bottom: 8, left: 0 }}>
              <CartesianGrid strokeDasharray="3 3" stroke="#27272a" />
              <XAxis
                dataKey="name"
                tick={{ fill: "#a1a1aa", fontSize: 11 }}
                interval={0}
                angle={period === "month" ? -35 : 0}
                textAnchor={period === "month" ? "end" : "middle"}
                height={period === "month" ? 56 : 32}
              />
              <YAxis
                tick={{ fill: "#a1a1aa", fontSize: 11 }}
                width={40}
                unit=" km"
              />
              <Tooltip
                contentStyle={{
                  background: "#18181b",
                  border: "1px solid #3f3f46",
                  borderRadius: "12px",
                }}
                labelStyle={{ color: "#fafafa" }}
              />
              <Bar dataKey="km" fill="#ff5c33" radius={[6, 6, 0, 0]} name="Distance" />
            </BarChart>
          </ResponsiveContainer>
        </div>
      )}
    </div>
  );
}

function SummaryCard({
  title,
  km,
  dur,
  count,
}: {
  title: string;
  km: number;
  dur: number;
  count: number;
}) {
  return (
    <div className="rounded-2xl border border-white/10 bg-white/[0.03] px-4 py-3">
      <p className="text-xs uppercase tracking-wider text-zinc-500">{title}</p>
      <p className="mt-1 text-xl font-semibold">
        {(Math.round(km * 100) / 100).toFixed(2)} km
      </p>
      <p className="text-sm text-zinc-500">
        {formatDuration(dur)} · {count} runs
      </p>
    </div>
  );
}
