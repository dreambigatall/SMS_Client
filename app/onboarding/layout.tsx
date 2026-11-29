"use client";

import { BRAND_NAME } from "@/lib/constants";
import { getAccessToken } from "@/store/uistate/auth-session";
import { getOnboarding } from "@/store/uistate/onboarding-session";
import { Spin, Typography } from "antd";
import { useRouter } from "next/navigation";
import { useEffect, useState, type ReactNode } from "react";

export default function OnboardingLayout({ children }: { children: ReactNode }) {
  const router = useRouter();
  const [ready, setReady] = useState(false);

  useEffect(() => {
    const token = getAccessToken();
    if (!token) {
      router.replace("/login?next=/onboarding");
      return;
    }

    const onboarding = getOnboarding();
    if (onboarding && !onboarding.showWizard) {
      router.replace("/dashboard");
      return;
    }

    queueMicrotask(() => setReady(true));
  }, [router]);

  if (!ready) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-neutral-50">
        <Spin size="large" tip="Loading setup…" />
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-neutral-50 px-4 py-10">
      <div className="mx-auto mb-8 max-w-3xl text-center">
        <Typography.Text
          type="secondary"
          className="text-xs font-semibold uppercase tracking-wider"
        >
          {BRAND_NAME}
        </Typography.Text>
      </div>
      {children}
    </div>
  );
}
