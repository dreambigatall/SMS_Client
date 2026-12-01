import axios, { AxiosError, type AxiosResponse } from "axios";
import {
  getAccessToken,
  getRefreshToken,
  setAccessToken,
  setRefreshToken,
} from "@/store/uistate/auth-session";
import { clearFullAuth } from "@/store/uistate/auth-logout";
import { setOnboarding } from "@/store/uistate/onboarding-session";
import { setSessionUser } from "@/store/uistate/user-session";
import type { OnboardingState } from "@/lib/onboarding";
import type { SessionUser } from "@/lib/session-user";
import { getApiErrorCode } from "@/lib/api-error";
import { sebAttemptHeaders, sebJsHeaders } from "@/lib/seb";

type ApiEnvelope<T = unknown, TMeta = unknown> = {
  success: boolean;
  message: string;
  data: T;
  meta: TMeta | null;
  error?: unknown;
};

type ApiErrorPayload = {
  code?: string;
  message?: string | string[];
  error?: {
    code?: string;
    message?: string | string[];
    details?: unknown;
  };
};

type RefreshResponse = {
  accessToken: string;
  refreshToken: string;
  user: SessionUser;
  onboarding?: OnboardingState;
};

type RetriableRequestConfig = NonNullable<AxiosError["config"]> & {
  _sessionRefreshRetried?: boolean;
};

const HARD_LOGOUT_CODES = new Set(["USER_NOT_ACTIVE", "SCHOOL_NOT_ACTIVE"]);

/**
 * 401 codes that a refresh can fix: the access token expired (passport returns
 * a plain UNAUTHORIZED) or was invalidated by a role/permission change.
 */
const REFRESHABLE_CODES = new Set(["SESSION_INVALIDATED", "UNAUTHORIZED"]);

/** Auth endpoints that must never trigger a refresh-and-retry loop. */
const NO_REFRESH_PATHS = [
  "/auth/refresh",
  "/auth/login",
  "/auth/student-login",
  "/auth/logout",
];

let authInvalidationRedirectStarted = false;
let refreshPromise: Promise<RefreshResponse> | null = null;

function isApiEnvelope(value: unknown): value is ApiEnvelope {
  return (
    value !== null &&
    value !== undefined &&
    typeof value === "object" &&
    "success" in value &&
    "data" in value &&
    "meta" in value
  );
}

function getApiErrorCodeFromPayload(data: unknown): string | undefined {
  if (!data || typeof data !== "object") return undefined;
  const payload = data as ApiErrorPayload;
  return payload.error?.code ?? payload.code;
}

function unwrapApiEnvelopeResponse<T = unknown>(
  response: AxiosResponse,
): AxiosResponse<T> {
  const payload = response.data;
  if (!isApiEnvelope(payload)) return response as AxiosResponse<T>;

  response.data =
    payload.meta !== null
      ? { data: payload.data, meta: payload.meta }
      : payload.data;

  return response as AxiosResponse<T>;
}

async function refreshSession(): Promise<RefreshResponse> {
  if (!refreshPromise) {
    const currentRefreshToken = getRefreshToken();
    if (!currentRefreshToken) {
      return Promise.reject(new Error("No refresh token"));
    }
    // Single-flight: refresh tokens rotate, so concurrent refreshes would race.
    refreshPromise = api
      .post<RefreshResponse>("/auth/refresh", {
        refreshToken: currentRefreshToken,
      })
      .then((response) => response.data)
      .then((data) => {
        setAccessToken(data.accessToken);
        setRefreshToken(data.refreshToken);
        setSessionUser(data.user);
        if (data.onboarding) setOnboarding(data.onboarding);
        return data;
      })
      .finally(() => {
        refreshPromise = null;
      });
  }

  return refreshPromise;
}

function redirectToLoginAfterAuthInvalidation(code: string): void {
  if (typeof window === "undefined" || authInvalidationRedirectStarted) {
    return;
  }

  authInvalidationRedirectStarted = true;
  clearFullAuth();

  const currentPath = `${window.location.pathname}${window.location.search}`;
  const next =
    currentPath.startsWith("/login") || currentPath.startsWith("/register")
      ? "/dashboard"
      : currentPath;
  const loginUrl = `/login?next=${encodeURIComponent(
    next,
  )}&reason=session-invalidated&code=${encodeURIComponent(code)}`;

  window.location.replace(loginUrl);
}

const baseURL =
  process.env.NEXT_PUBLIC_API_BASE_URL ?? "http://localhost:3001/api";

export const api = axios.create({
  baseURL,
  headers: {
    "Content-Type": "application/json",
  },
});

function isNoRefreshPath(url: string | undefined): boolean {
  return NO_REFRESH_PATHS.some((path) => url?.endsWith(path));
}

api.interceptors.request.use((config) => {
  const token = getAccessToken();
  if (token && !isNoRefreshPath(config.url)) {
    config.headers.Authorization = `Bearer ${token}`;
  }
  // Inside Safe Exam Browser: forward its JavaScript-API key hashes too.
  // Plus the per-attempt pass the server issued after a successful check.
  const seb = { ...sebJsHeaders(), ...sebAttemptHeaders(config.url) };
  for (const [name, value] of Object.entries(seb)) {
    config.headers[name] = value;
  }
  return config;
});

api.interceptors.response.use(
  (response) => unwrapApiEnvelopeResponse(response),
  async (error: unknown) => {
    if (error instanceof AxiosError) {
      const status = error.response?.status;
      const code =
        getApiErrorCode(error) ??
        getApiErrorCodeFromPayload(error.response?.data);
      const originalRequest = error.config as
        | RetriableRequestConfig
        | undefined;

      if (
        status === 401 &&
        code &&
        REFRESHABLE_CODES.has(code) &&
        getRefreshToken() &&
        originalRequest &&
        !originalRequest._sessionRefreshRetried &&
        !isNoRefreshPath(originalRequest.url)
      ) {
        try {
          originalRequest._sessionRefreshRetried = true;
          const refreshed = await refreshSession();
          originalRequest.headers.Authorization = `Bearer ${refreshed.accessToken}`;
          return api.request(originalRequest);
        } catch {
          redirectToLoginAfterAuthInvalidation(code);
          return Promise.reject(error);
        }
      }

      if (status === 401 && code && HARD_LOGOUT_CODES.has(code)) {
        redirectToLoginAfterAuthInvalidation(code);
      }
    }

    return Promise.reject(error);
  },
);
