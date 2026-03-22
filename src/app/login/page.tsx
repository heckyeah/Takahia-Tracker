import Link from "next/link";
import { Suspense } from "react";
import { LoginForm } from "@/components/LoginForm";

export default async function LoginPage({
  searchParams,
}: {
  searchParams: Promise<{ error?: string }>;
}) {
  const { error } = await searchParams;

  return (
    <div className="mx-auto flex min-h-full max-w-md flex-col justify-center px-4 py-16">
      <div className="mb-8 text-center">
        <p className="text-sm uppercase tracking-[0.25em] text-zinc-500">
          Takahia
        </p>
        <h1 className="mt-2 text-3xl font-semibold tracking-tight">Sign in</h1>
      </div>
      {error === "auth" && (
        <p className="mb-4 rounded-xl border border-red-500/40 bg-red-500/10 px-4 py-3 text-center text-sm text-red-200">
          Something went wrong signing you in. Try again.
        </p>
      )}
      <Suspense
        fallback={
          <div className="rounded-xl border border-white/10 px-4 py-8 text-center text-zinc-500">
            Loading…
          </div>
        }
      >
        <LoginForm />
      </Suspense>
      <p className="mt-6 text-center text-sm text-zinc-500">
        No account?{" "}
        <Link href="/signup" className="text-[#ff5c33] hover:underline">
          Create one
        </Link>
      </p>
    </div>
  );
}
