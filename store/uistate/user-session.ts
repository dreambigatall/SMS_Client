import { USER_STORAGE_KEY } from "@/lib/constants";
import type { SessionUser } from "@/lib/session-user";

let cachedUser: SessionUser | null = null;

export function getSessionUser(): SessionUser | null {
  if (typeof window === "undefined") return null;
  if (cachedUser) return cachedUser;
  const raw = localStorage.getItem(USER_STORAGE_KEY);
  if (!raw) return null;
  try {
    cachedUser = JSON.parse(raw) as SessionUser;
    return cachedUser;
  } catch {
    return null;
  }
}

export function setSessionUser(user: SessionUser | null): void {
  cachedUser = user;
  if (typeof window === "undefined") return;
  if (user) localStorage.setItem(USER_STORAGE_KEY, JSON.stringify(user));
  else localStorage.removeItem(USER_STORAGE_KEY);
}

export function clearSessionUser(): void {
  setSessionUser(null);
}
