import { TOKEN_STORAGE_KEY } from "@/lib/constants";

let accessToken: string | null = null;

function readStoredToken(): string | null {
  if (typeof window === "undefined") return null;
  return localStorage.getItem(TOKEN_STORAGE_KEY);
}

export function getAccessToken(): string | null {
  if (accessToken) return accessToken;
  const stored = readStoredToken();
  if (stored) accessToken = stored;
  return accessToken;
}

export function setAccessToken(token: string | null): void {
  accessToken = token;
  if (typeof window === "undefined") return;
  if (token) localStorage.setItem(TOKEN_STORAGE_KEY, token);
  else localStorage.removeItem(TOKEN_STORAGE_KEY);
}

export function clearAccessToken(): void {
  setAccessToken(null);
}

export function clearAuthSession(): void {
  clearAccessToken();
  // user cleared from user-session to avoid circular imports — import in caller
}
