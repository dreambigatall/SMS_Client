"use client";

import { BRAND_NAME } from "@/lib/constants";
import { isInSeb, refreshSebKeys } from "@/lib/seb";
import type { SessionUser } from "@/lib/session-user";
import { logout } from "@/store/serverstate/server/auth/mutation";
import { getAccessToken } from "@/store/uistate/auth-session";
import { getSessionUser } from "@/store/uistate/user-session";
import { SafetyCertificateOutlined } from "@ant-design/icons";
import { Alert, Button, Spin, Typography } from "antd";
import { usePathname, useRouter } from "next/navigation";
import { useEffect, useState, type ReactNode } from "react";

/**
 * Minimal layout for pages opened inside Safe Exam Browser: no sidebar or
 * links elsewhere in the app, just the exam. SEB has its own browser
 * storage, so students sign in again here.
 */
export function SebShell({ children }: { children: ReactNode }) {
  const router = useRouter();
  const pathname = usePathname();
  const [user, setUser] = useState<SessionUser | null>(null);
  const [ready, setReady] = useState(false);
  const [inSeb, setInSeb] = useState(true);

  useEffect(() => {
    let cancelled = false;
    const u = getSessionUser();
    if (!getAccessToken() || !u) {
      const next = `${window.location.pathname}${window.location.search}`;
      router.replace(`/login?as=student&next=${encodeURIComponent(next)}`);
      return;
    }
    if (u.mustChangePassword) {
      const next = `${window.location.pathname}${window.location.search}`;
      router.replace(
        `/dashboard/account/password?required=1&next=${encodeURIComponent(next)}`,
      );
      return;
    }
    // Keys from SEB's JS API are tied to the page URL; refresh on navigation.
    void refreshSebKeys().then(() => {
      if (cancelled) return;
      setUser(u);
      setInSeb(isInSeb());
      setReady(true);
    });
    return () => {
      cancelled = true;
    };
  }, [pathname, router]);

  if (!ready) {
    return (
      <div className="flex min-h-screen items-center justify-center">
        <Spin size="large" />
      </div>
    );
  }

  const name = [user?.firstName, user?.lastName].filter(Boolean).join(" ");

  return (
    <div className="min-h-screen bg-neutral-50">
      <header className="flex h-14 items-center justify-between border-b bg-white px-6">
        <Typography.Text strong>
          <SafetyCertificateOutlined className="text-teal-700" /> {BRAND_NAME}{" "}
          exam
        </Typography.Text>
        <div className="flex items-center gap-3">
          <Typography.Text type="secondary">{name}</Typography.Text>
          {pathname?.startsWith("/seb/attempt") ? null : (
            <Button
              size="small"
              onClick={async () => {
                await logout();
                router.replace("/login?as=student&next=/seb/start");
              }}
            >
              Sign out
            </Button>
          )}
        </div>
      </header>
      <main className="p-6">
        {!inSeb ? (
          <Alert
            className="mx-auto mb-4 max-w-4xl"
            type="warning"
            showIcon
            message="You are not in Safe Exam Browser"
            description="Exams that require Safe Exam Browser will refuse to start here."
          />
        ) : null}
        {user?.profileType !== "STUDENT" ? (
          <Alert
            className="mx-auto max-w-4xl"
            type="info"
            showIcon
            message="Sign in with a student account to take exams."
          />
        ) : (
          children
        )}
      </main>
    </div>
  );
}
