/** POST session tokens so the server can set auth cookies (better on mobile Safari). */
export async function syncSessionToServer(session: {
  access_token: string;
  refresh_token: string;
}): Promise<{ ok: true } | { ok: false; error: string }> {
  const res = await fetch(
    `${typeof window !== "undefined" ? window.location.origin : ""}/auth/set-session`,
    {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      credentials: "same-origin",
      body: JSON.stringify({
        access_token: session.access_token,
        refresh_token: session.refresh_token,
      }),
    },
  );

  const data = (await res.json().catch(() => ({}))) as {
    error?: string;
  };

  if (!res.ok) {
    return {
      ok: false,
      error:
        typeof data.error === "string"
          ? data.error
          : "Could not save your session on this device.",
    };
  }

  return { ok: true };
}
