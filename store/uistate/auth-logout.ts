import { clearAccessToken } from "./auth-session";
import { clearOnboarding } from "./onboarding-session";
import { clearSessionUser } from "./user-session";

export function clearFullAuth(): void {
  clearAccessToken();
  clearSessionUser();
  clearOnboarding();
}
