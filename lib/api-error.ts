import { AxiosError } from "axios";

type ApiErrorPayload = {
  code?: string;
  error?: {
    code?: string;
    message?: string | string[];
    details?: unknown;
  };
};

export function getApiErrorCode(err: unknown): string | undefined {
  if (!(err instanceof AxiosError)) return undefined;
  const data = err.response?.data as ApiErrorPayload | undefined;
  return data?.error?.code ?? data?.code;
}

export function getApiErrorMessage(err: unknown, fallback: string): string {
  if (err instanceof AxiosError) {
    const data = err.response?.data as
      | {
          message?: string | string[];
          error?: {
            message?: string | string[];
            details?: unknown;
          };
        }
      | undefined;
    if (typeof data?.message === "string") return data.message;
    if (Array.isArray(data?.message)) return data.message.join(", ");
    if (typeof data?.error?.message === "string") return data.error.message;
    if (Array.isArray(data?.error?.message)) {
      return data.error.message.join(", ");
    }
    if (Array.isArray(data?.error?.details)) {
      return data.error.details.join(", ");
    }
  }
  if (err instanceof Error) return err.message;
  return fallback;
}
