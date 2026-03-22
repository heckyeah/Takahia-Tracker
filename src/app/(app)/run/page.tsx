import { ActiveRunClient } from "@/components/ActiveRunClient";

export default function RunPage() {
  return (
    <div className="flex flex-1 flex-col gap-4">
      <div>
        <h1 className="text-2xl font-semibold tracking-tight">Live run</h1>
        <p className="mt-1 text-sm text-zinc-500">
          Use <strong className="font-medium text-zinc-400">HTTPS</strong> or{" "}
          <strong className="font-medium text-zinc-400">localhost</strong> — plain
          HTTP on a phone/IP address often blocks location. GPS works best
          outdoors.
        </p>
      </div>
      <ActiveRunClient />
    </div>
  );
}
