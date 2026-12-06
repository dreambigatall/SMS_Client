"use client";

import type { SessionUser } from "@/lib/session-user";
import {
  getCurrentUser,
  logout,
} from "@/store/serverstate/server/auth/mutation";
import { clearFullAuth } from "@/store/uistate/auth-logout";
import { getAccessToken } from "@/store/uistate/auth-session";
import { getOnboarding } from "@/store/uistate/onboarding-session";
import { getSessionUser } from "@/store/uistate/user-session";
import { usePathname, useRouter } from "next/navigation";
import { useEffect, useMemo, useState, type ReactNode } from "react";
import { AppFrame } from "./app-frame";
import { isParentOnly } from "./nav-config";
import "./shell.css";

const PASSWORD_PAGE = "/dashboard/account/password";

/** Where each account type lands after sign-in / on bare /dashboard. */
function mustChangePasswordRedirect(
  u: SessionUser | null,
  pathname: string | null,
): string | null {
  if (!u?.mustChangePassword || pathname === PASSWORD_PAGE) return null;
  return `${PASSWORD_PAGE}?required=1`;
}

export function DashboardShell({ children }: { children: ReactNode }) {
  const router = useRouter();
  const pathname = usePathname();
  const [authState, setAuthState] = useState<"check" | "in" | "out">("check");
  const [user, setUser] = useState<SessionUser | null>(null);
  const isStudentUser = user?.profileType === "STUDENT";
  const isParentOnlyUser = useMemo(() => isParentOnly(user), [user]);

  useEffect(() => {
    let cancelled = false;
    const t = getAccessToken();
    const u = getSessionUser();
    const ok = Boolean(t && u);
    if (!ok) {
      clearFullAuth();
      queueMicrotask(() => {
        if (!cancelled) setAuthState("out");
      });
      const next = encodeURIComponent(pathname || "/dashboard");
      router.replace(`/login?next=${next}`);
      return;
    }
    queueMicrotask(() => {
      if (cancelled) return;
      setUser(u);
      setAuthState("in");
      const forced = mustChangePasswordRedirect(u, pathname);
      if (forced) {
        router.replace(forced);
        return;
      }
      const onboarding = getOnboarding();
      const isSchoolStaff =
        u?.profileType !== "PARENT" && u?.profileType !== "STUDENT";
      if (onboarding?.showWizard && isSchoolStaff) {
        router.replace("/onboarding");
      }
    });

    const syncLatestSession = async () => {
      try {
        await getCurrentUser();
        if (cancelled) return;
        setUser(getSessionUser());
        setAuthState("in");
        const onboarding = getOnboarding();
        const refreshedUser = getSessionUser();
        const forced = mustChangePasswordRedirect(refreshedUser, pathname);
        if (forced) {
          router.replace(forced);
          return;
        }
        if (
          onboarding?.showWizard &&
          refreshedUser?.profileType !== "PARENT" &&
          refreshedUser?.profileType !== "STUDENT"
        ) {
          router.replace("/onboarding");
        }
      } catch {
        if (cancelled) return;
        clearFullAuth();
        setAuthState("out");
        const next = encodeURIComponent(pathname || "/dashboard");
        router.replace(`/login?next=${next}`);
      }
    };

    void syncLatestSession();
    const onVisibilityChange = () => {
      if (document.visibilityState === "visible") void syncLatestSession();
    };
    window.addEventListener("focus", syncLatestSession);
    document.addEventListener("visibilitychange", onVisibilityChange);
    return () => {
      cancelled = true;
      window.removeEventListener("focus", syncLatestSession);
      document.removeEventListener("visibilitychange", onVisibilityChange);
    };
  }, [pathname, router]);

  useEffect(() => {
    if (authState !== "in" || pathname !== "/dashboard") return;
    if (isStudentUser) router.replace("/dashboard/student");
    else if (isParentOnlyUser) router.replace("/dashboard/parent");
  }, [authState, isParentOnlyUser, isStudentUser, pathname, router]);

  if (authState === "check") {
    return (
      <div className="app-shell app-checking">
        <p className="app-checking-card" role="status">
          <span className="app-spinner" aria-hidden="true" />
          Checking session…
        </p>
      </div>
    );
  }

  if (authState === "out") return null;

  const signOut = () => {
    void logout().finally(() => router.replace("/login"));
  };

  return (
    <AppFrame user={user} pathname={pathname} onSignOut={signOut}>
      {children}
    </AppFrame>
  );
}
