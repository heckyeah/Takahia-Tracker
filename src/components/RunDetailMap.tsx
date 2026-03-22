"use client";

import dynamic from "next/dynamic";

const RunMap = dynamic(
  () => import("@/components/RunMap").then((m) => m.RunMap),
  { ssr: false, loading: () => <MapPlaceholder /> },
);

function MapPlaceholder() {
  return (
    <div className="flex h-full min-h-[200px] items-center justify-center rounded-2xl border border-white/10 bg-[#111]">
      <p className="text-sm text-zinc-500">Loading map…</p>
    </div>
  );
}

export function RunDetailMap({ coordinates }: { coordinates: number[][] }) {
  return (
    <RunMap
      coordinates={coordinates}
      followLatest={false}
      className="h-full w-full rounded-2xl border border-white/10"
    />
  );
}
