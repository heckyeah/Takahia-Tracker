"use client";

import { useState } from "react";
import { useSearchParams } from "next/navigation";
import { syncSessionToServer } from "@/lib/auth/sync-session";
import { createClient } from "@/lib/supabase/client";
import { safeNextPath } from "@/lib/safe-next-path";

export function LoginForm() {
  const searchParams = useSearchParams();
  const next = safeNextPath(searchParams.get("next"));
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    setLoading(true);
    const supabase = createClient();
    const { data, error: err } = await supabase.auth.signInWithPassword({
      email,
      password,
    });
    if (err) {
      setLoading(false);
      setError(err.message);
      return;
    }
    if (!data.session) {
      setLoading(false);
      setError(
        "No session returned. If email confirmation is required, check your inbox. On a LAN URL (e.g. 192.168.x.x), add that exact origin in Supabase → Authentication → URL Configuration → Redirect URLs.",
      );
      return;
    }

    const synced = await syncSessionToServer({
      access_token: data.session.access_token,
      refresh_token: data.session.refresh_token,
    });
    if (!synced.ok) {
      setLoading(false);
      setError(synced.error);
      return;
    }

    window.location.assign(next);
  }

  return (
    <form onSubmit={handleSubmit} className="flex flex-col gap-4">
      <label className="flex flex-col gap-2 text-sm">
        <span className="text-zinc-400">Email</span>
        <input
          type="email"
          autoComplete="email"
          required
          value={email}
          onChange={(e) => setEmail(e.target.value)}
          className="rounded-xl border border-white/15 bg-black/50 px-4 py-3 text-zinc-100 outline-none ring-[#ff5c33]/0 transition focus:border-[#ff5c33]/50 focus:ring-2 focus:ring-[#ff5c33]/30"
        />
      </label>
      <label className="flex flex-col gap-2 text-sm">
        <span className="text-zinc-400">Password</span>
        <input
          type="password"
          autoComplete="current-password"
          required
          value={password}
          onChange={(e) => setPassword(e.target.value)}
          className="rounded-xl border border-white/15 bg-black/50 px-4 py-3 text-zinc-100 outline-none focus:border-[#ff5c33]/50 focus:ring-2 focus:ring-[#ff5c33]/30"
        />
      </label>
      {error && (
        <p className="rounded-xl border border-red-500/40 bg-red-500/10 px-4 py-3 text-sm text-red-200">
          {error}
        </p>
      )}
      <button
        type="submit"
        disabled={loading}
        className="mt-2 rounded-full bg-[#ff5c33] py-3 text-center font-semibold text-black transition hover:bg-[#ff784f] disabled:opacity-50"
      >
        {loading ? "Signing in…" : "Sign in"}
      </button>
    </form>
  );
}
