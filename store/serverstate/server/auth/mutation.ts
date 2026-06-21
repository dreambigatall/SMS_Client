import { useMutation } from "@tanstack/react-query";
import type { OnboardingState } from "@/lib/onboarding";
import type { SessionUser } from "@/lib/session-user";
import { setAccessToken } from "@/store/uistate/auth-session";
import { setOnboarding } from "@/store/uistate/onboarding-session";
import { setSessionUser } from "@/store/uistate/user-session";
import { api } from "../lib/api-client";

export interface LoginDto {
  email: string;
  password: string;
}

export interface LoginResponse {
  accessToken: string;
  user: SessionUser;
  onboarding?: OnboardingState;
}

type MeResponse = SessionUser & { onboarding?: OnboardingState };

function applyAuthSession(data: {
  accessToken?: string;
  user: SessionUser;
  onboarding?: OnboardingState;
}) {
  if (data.accessToken) setAccessToken(data.accessToken);
  setSessionUser(data.user);
  if (data.onboarding) setOnboarding(data.onboarding);
}

function splitMeResponse(data: MeResponse): {
  user: SessionUser;
  onboarding?: OnboardingState;
} {
  const { onboarding, ...user } = data;
  return { user: user as SessionUser, onboarding };
}

export interface RegisterWithCodeDto {
  inviteCode: string;
  email: string;
  password: string;
  firstName: string;
  lastName: string;
}

export async function refreshCurrentSession() {
  const { data } = await api.post<LoginResponse>("/auth/refresh");
  applyAuthSession(data);
  return data.user;
}

export async function getCurrentUser() {
  const { data } = await api.get<MeResponse>("/auth/me");
  const { user, onboarding } = splitMeResponse(data);
  setSessionUser(user);
  if (onboarding) setOnboarding(onboarding);
  return user;
}

export function useLogin() {
  return useMutation({
    mutationFn: async (body: LoginDto) => {
      const { data } = await api.post<LoginResponse>("/auth/login", body);
      return data;
    },
    onSuccess: (data) => {
      applyAuthSession(data);
    },
  });
}

export function useRegisterWithCode() {
  return useMutation({
    mutationFn: async (body: RegisterWithCodeDto) => {
      const { data } = await api.post<unknown>(
        "/auth/register-with-code",
        body,
      );
      return data;
    },
  });
}
