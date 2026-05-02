/**
 * Auth domain has no GET endpoints in the current API surface.
 * Use `auth/mutation.ts` for login and register-with-code.
 */
export const authKeys = {
  all: ["auth"] as const,
};
