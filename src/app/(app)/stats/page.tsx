import { createClient } from "@/lib/supabase/server";
import { StatsClient } from "@/components/StatsClient";
import type { RunRow } from "@/types/run";

export default async function StatsPage() {
  const supabase = await createClient();
  const { data } = await supabase
    .from("runs")
    .select("*")
    .order("started_at", { ascending: false });

  return <StatsClient runs={(data ?? []) as RunRow[]} />;
}
