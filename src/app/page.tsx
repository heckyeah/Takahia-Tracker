import Link from "next/link";
import { createClient } from "@/lib/supabase/server";
import { redirect } from "next/navigation";

export default async function LandingPage() {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (user) redirect("/home");

  return (
    <div className="flex min-h-full flex-col">
      <div className="mx-auto flex max-w-lg flex-1 flex-col justify-center px-6 py-20">
        <p className="text-sm uppercase tracking-[0.3em] text-zinc-500">
          Takahia
        </p>
        <h1 className="mt-4 text-4xl font-semibold leading-tight tracking-tight sm:text-5xl">
          Your runs,
          <br />
          mapped and measured.
        </h1>
        <p className="mt-6 text-lg leading-relaxed text-zinc-400">
          Track distance, pace, elevation, and cadence. See every route on the map
          and review weekly, monthly, and yearly stats.
        </p>
        <div className="mt-10 flex flex-col gap-3 sm:flex-row">
          <Link
            href="/signup"
            className="flex flex-1 items-center justify-center rounded-full bg-[#ff5c33] px-8 py-4 text-center font-semibold text-black transition hover:bg-[#ff784f]"
          >
            Get started
          </Link>
          <Link
            href="/login"
            className="flex flex-1 items-center justify-center rounded-full border border-white/20 px-8 py-4 text-center font-semibold text-zinc-100 transition hover:bg-white/5"
          >
            Sign in
          </Link>
        </div>
      </div>
    </div>
  );
}
