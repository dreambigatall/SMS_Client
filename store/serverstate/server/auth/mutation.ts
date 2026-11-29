import { useMutation } from "@tanstack/react-query";
import type { OnboardingState } from "@/lib/onboarding";
import type { SessionUser } from "@/lib/session-user";
import {
  getRefreshToken,
  setAccessToken,
  setRefreshToken,
} from "@/store/uistate/auth-session";
import { clearFullAuth } from "@/store/uistate/auth-logout";
import { setOnboarding } from "@/store/uistate/onboarding-session";
import { setSessionUser } from "@/store/uistate/user-session";
import { api } from "../lib/api-client";

export interface LoginDto {
  email: string;
  password: string;
}

export interface StudentLoginDto {
  schoolCode: string;
  admissionNumber: string;
  password: string;
}

export interface ChangePasswordDto {
  currentPassword: string;
  newPassword: string;
}

export interface LoginResponse {
  accessToken: string;
  accessTokenExpiresIn?: number;
  refreshToken: string;
  refreshTokenExpiresAt?: string;
  user: SessionUser;
  onboarding?: OnboardingState;
}

type MeResponse = SessionUser & { onboarding?: OnboardingState };

function applyAuthSession(data: {
  accessToken?: string;
  refreshToken?: string;
  user: SessionUser;
  onboarding?: OnboardingState;
}) {
  if (data.accessToken) setAccessToken(data.accessToken);
  if (data.refreshToken) setRefreshToken(data.refreshToken);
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
  const refreshToken = getRefreshToken();
  if (!refreshToken) throw new Error("No refresh token");
  const { data } = await api.post<LoginResponse>("/auth/refresh", {
    refreshToken,
  });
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

/** Ends this device's session on the server (best effort) and locally. */
export async function logout() {
  const refreshToken = getRefreshToken();
  try {
    if (refreshToken) await api.post("/auth/logout", { refreshToken });
  } catch {
    // The local session is cleared regardless.
  } finally {
    clearFullAuth();
  }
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

export function useStudentLogin() {
  return useMutation({
    mutationFn: async (body: StudentLoginDto) => {
      const { data } = await api.post<LoginResponse>(
        "/auth/student-login",
        body,
      );
      return data;
    },
    onSuccess: (data) => {
      applyAuthSession(data);
    },
  });
}

export function useChangePassword() {
  return useMutation({
    mutationFn: async (body: ChangePasswordDto) => {
      const { data } = await api.post<LoginResponse>(
        "/auth/change-password",
        body,
      );
      return data;
    },
    // The server signs out other sessions and returns a fresh one for us.
    onSuccess: (data) => {
      applyAuthSession(data);
    },
  });
}

export function useLogoutAll() {
  return useMutation({
    mutationFn: async () => {
      await api.post("/auth/logout-all");
    },
    onSettled: () => {
      clearFullAuth();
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
