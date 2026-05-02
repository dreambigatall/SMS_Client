const SESSION_KEY = "school-mgmt:platform-admin-key";

/**
 * Platform-admin requests use `x-platform-admin-key`.
 * - `NEXT_PUBLIC_PLATFORM_ADMIN_KEY` in `.env`, or
 * - value saved from `/platform-admin` (sessionStorage) for the browser session.
 */
export function getPlatformAdminHeaders():
  | { "x-platform-admin-key": string }
  | undefined {
  if (typeof window !== "undefined") {
    const session = sessionStorage.getItem(SESSION_KEY);
    if (session) return { "x-platform-admin-key": session };
  }
  const env = process.env.NEXT_PUBLIC_PLATFORM_ADMIN_KEY;
  if (!env) return undefined;
  return { "x-platform-admin-key": env };
}

export function setPlatformAdminSessionKey(key: string | null): void {
  if (typeof window === "undefined") return;
  if (key) sessionStorage.setItem(SESSION_KEY, key);
  else sessionStorage.removeItem(SESSION_KEY);
}
