import { clearAuthSession } from "./auth-session";
import { clearOnboarding } from "./onboarding-session";
import { clearSessionUser } from "./user-session";

export function clearFullAuth(): void {
  clearAuthSession();
  clearSessionUser();
  clearOnboarding();
}
