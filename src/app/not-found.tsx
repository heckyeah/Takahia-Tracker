import Link from "next/link";

export default function NotFound() {
  return (
    <div className="flex min-h-full flex-col items-center justify-center px-6 py-24 text-center">
      <p className="text-sm uppercase tracking-[0.2em] text-zinc-500">404</p>
      <h1 className="mt-2 text-2xl font-semibold">Page not found</h1>
      <Link
        href="/"
        className="mt-8 rounded-full bg-[#ff5c33] px-8 py-3 font-semibold text-black hover:bg-[#ff784f]"
      >
        Back to app
      </Link>
    </div>
  );
}
