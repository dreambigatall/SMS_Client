import { ONBOARDING_STORAGE_KEY } from "@/lib/constants";
import type { OnboardingState } from "@/lib/onboarding";

let cachedOnboarding: OnboardingState | null = null;

export function getOnboarding(): OnboardingState | null {
  if (typeof window === "undefined") return null;
  if (cachedOnboarding) return cachedOnboarding;
  const raw = localStorage.getItem(ONBOARDING_STORAGE_KEY);
  if (!raw) return null;
  try {
    cachedOnboarding = JSON.parse(raw) as OnboardingState;
    return cachedOnboarding;
  } catch {
    return null;
  }
}

export function setOnboarding(state: OnboardingState | null): void {
  cachedOnboarding = state;
  if (typeof window === "undefined") return;
  if (state) localStorage.setItem(ONBOARDING_STORAGE_KEY, JSON.stringify(state));
  else localStorage.removeItem(ONBOARDING_STORAGE_KEY);
}

export function clearOnboarding(): void {
  setOnboarding(null);
}
