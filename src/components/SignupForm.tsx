"use client";

import { useState } from "react";
import Link from "next/link";
import { syncSessionToServer } from "@/lib/auth/sync-session";
import { createClient } from "@/lib/supabase/client";
import { safeNextPath } from "@/lib/safe-next-path";

export function SignupForm() {
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);
  const [done, setDone] = useState(false);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    setLoading(true);
    const supabase = createClient();
    const { data, error: err } = await supabase.auth.signUp({
      email,
      password,
    });
    if (err) {
      setLoading(false);
      setError(err.message);
      return;
    }
    if (data.session) {
      const synced = await syncSessionToServer({
        access_token: data.session.access_token,
        refresh_token: data.session.refresh_token,
      });
      setLoading(false);
      if (!synced.ok) {
        setError(synced.error);
        return;
      }
      window.location.assign(safeNextPath("/home"));
      return;
    }
    setLoading(false);
    setDone(true);
  }

  if (done) {
    return (
      <div className="rounded-2xl border border-white/10 bg-white/[0.03] px-4 py-8 text-center text-zinc-300">
        <p className="font-medium text-zinc-100">Check your email</p>
        <p className="mt-2 text-sm text-zinc-500">
          We sent a confirmation link if your project requires email verification.
          You can sign in after confirming.
        </p>
        <Link
          href="/login"
          className="mt-6 inline-block text-[#ff5c33] hover:underline"
        >
          Back to sign in
        </Link>
      </div>
    );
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
          className="rounded-xl border border-white/15 bg-black/50 px-4 py-3 text-zinc-100 outline-none focus:border-[#ff5c33]/50 focus:ring-2 focus:ring-[#ff5c33]/30"
        />
      </label>
      <label className="flex flex-col gap-2 text-sm">
        <span className="text-zinc-400">Password</span>
        <input
          type="password"
          autoComplete="new-password"
          required
          minLength={6}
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
        {loading ? "Creating…" : "Create account"}
      </button>
    </form>
  );
}
