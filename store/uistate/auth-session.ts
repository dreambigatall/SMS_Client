import { REFRESH_TOKEN_STORAGE_KEY, TOKEN_STORAGE_KEY } from "@/lib/constants";

let accessToken: string | null = null;
let refreshToken: string | null = null;

function readStored(key: string): string | null {
  if (typeof window === "undefined") return null;
  return localStorage.getItem(key);
}

function writeStored(key: string, value: string | null): void {
  if (typeof window === "undefined") return;
  if (value) localStorage.setItem(key, value);
  else localStorage.removeItem(key);
}

export function getAccessToken(): string | null {
  if (accessToken) return accessToken;
  const stored = readStored(TOKEN_STORAGE_KEY);
  if (stored) accessToken = stored;
  return accessToken;
}

export function setAccessToken(token: string | null): void {
  accessToken = token;
  writeStored(TOKEN_STORAGE_KEY, token);
}

/** Long-lived token used only to obtain new access tokens (rotates on use). */
export function getRefreshToken(): string | null {
  if (refreshToken) return refreshToken;
  const stored = readStored(REFRESH_TOKEN_STORAGE_KEY);
  if (stored) refreshToken = stored;
  return refreshToken;
}

export function setRefreshToken(token: string | null): void {
  refreshToken = token;
  writeStored(REFRESH_TOKEN_STORAGE_KEY, token);
}

export function clearAccessToken(): void {
  setAccessToken(null);
}

export function clearAuthSession(): void {
  setAccessToken(null);
  setRefreshToken(null);
  // user cleared from user-session to avoid circular imports — import in caller
}
