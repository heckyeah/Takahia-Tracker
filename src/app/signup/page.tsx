import Link from "next/link";
import { SignupForm } from "@/components/SignupForm";

export default function SignupPage() {
  return (
    <div className="mx-auto flex min-h-full max-w-md flex-col justify-center px-4 py-16">
      <div className="mb-8 text-center">
        <p className="text-sm uppercase tracking-[0.25em] text-zinc-500">
          Takahia
        </p>
        <h1 className="mt-2 text-3xl font-semibold tracking-tight">
          Create account
        </h1>
      </div>
      <SignupForm />
      <p className="mt-6 text-center text-sm text-zinc-500">
        Already have an account?{" "}
        <Link href="/login" className="text-[#ff5c33] hover:underline">
          Sign in
        </Link>
      </p>
    </div>
  );
}
