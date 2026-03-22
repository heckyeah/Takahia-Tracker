/** Prevent open redirects — only allow same-app relative paths. */
export function safeNextPath(next: string | null | undefined): string {
  if (next == null || next === "") return "/home";
  const trimmed = next.trim();
  if (!trimmed.startsWith("/") || trimmed.startsWith("//")) return "/home";
  return trimmed;
}
