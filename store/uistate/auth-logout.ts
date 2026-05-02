import { clearAccessToken } from "./auth-session";
import { clearSessionUser } from "./user-session";

export function clearFullAuth(): void {
  clearAccessToken();
  clearSessionUser();
}
