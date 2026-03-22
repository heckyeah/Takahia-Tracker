import { createServerClient } from "@supabase/ssr";
import { type NextRequest, NextResponse } from "next/server";

/**
 * Persists the Supabase session as Set-Cookie headers from the server.
 * Mobile Safari (and some LAN setups) often fail when large auth cookies are
 * written only via document.cookie in the browser.
 */
export async function POST(request: NextRequest) {
  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: "Invalid JSON" }, { status: 400 });
  }

  const access_token =
    body && typeof body === "object" && "access_token" in body
      ? (body as { access_token?: unknown }).access_token
      : undefined;
  const refresh_token =
    body && typeof body === "object" && "refresh_token" in body
      ? (body as { refresh_token?: unknown }).refresh_token
      : undefined;

  if (typeof access_token !== "string" || typeof refresh_token !== "string") {
    return NextResponse.json(
      { error: "access_token and refresh_token are required" },
      { status: 400 },
    );
  }

  const jsonResponse = NextResponse.json({ ok: true as const });

  const supabase = createServerClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!,
    {
      cookies: {
        getAll() {
          return request.cookies.getAll();
        },
        setAll(cookiesToSet) {
          cookiesToSet.forEach(({ name, value, options }) => {
            jsonResponse.cookies.set(name, value, options);
          });
        },
      },
    },
  );

  const { error } = await supabase.auth.setSession({
    access_token,
    refresh_token,
  });

  if (error) {
    return NextResponse.json({ error: error.message }, { status: 401 });
  }

  return jsonResponse;
}
