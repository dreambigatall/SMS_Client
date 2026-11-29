"use client";

import {
  useLogin,
  useStudentLogin,
  type LoginResponse,
} from "@/store/serverstate/server/auth/mutation";
import { getApiErrorCode, getApiErrorMessage } from "@/lib/api-error";
import { KeyOutlined } from "@ant-design/icons";
import { App, Alert, Button, Card, Form, Input, Tabs, Typography } from "antd";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { useEffect, useMemo, useState } from "react";

const PENDING_APPROVAL_CODES = new Set([
  "USER_PENDING_APPROVAL",
  "SCHOOL_PENDING_PLATFORM_APPROVAL",
]);

const BLOCKED_CODES = new Set(["USER_NOT_ACTIVE", "SCHOOL_NOT_ACTIVE"]);

function LoginStatusAlert({ code }: { code: string | null }) {
  if (!code) return null;

  if (PENDING_APPROVAL_CODES.has(code)) {
    return (
      <Alert
        type="info"
        showIcon
        className="mb-4"
        message="Awaiting approval"
        description={
          code === "SCHOOL_PENDING_PLATFORM_APPROVAL"
            ? "Your school registration is waiting for platform activation. You will receive access once an administrator approves it."
            : "Your account is waiting for approval from your school administrator."
        }
      />
    );
  }

  if (BLOCKED_CODES.has(code)) {
    return (
      <Alert
        type="error"
        showIcon
        className="mb-4"
        message="Account unavailable"
        description="This account or school has been suspended. Contact your administrator for help."
      />
    );
  }

  return null;
}

export function LoginForm() {
  const { message } = App.useApp();
  const router = useRouter();
  const searchParams = useSearchParams();
  const nextPath = searchParams.get("next") ?? "/dashboard";
  const reason = searchParams.get("reason");
  const urlCode = searchParams.get("code");
  const login = useLogin();
  const studentLogin = useStudentLogin();
  const [loading, setLoading] = useState(false);
  const [mode, setMode] = useState<"staff" | "student">(
    searchParams.get("as") === "student" ? "student" : "staff",
  );
  const [loginErrorCode, setLoginErrorCode] = useState<string | null>(null);

  const statusCode = useMemo(
    () => loginErrorCode ?? urlCode,
    [loginErrorCode, urlCode],
  );

  useEffect(() => {
    if (reason !== "session-invalidated") return;

    message.warning(
      "Your session was refreshed because your role, permissions, or account status changed. Please sign in again.",
    );
  }, [message, reason]);

  const submit = async (run: () => Promise<LoginResponse>) => {
    setLoading(true);
    setLoginErrorCode(null);
    try {
      const data = await run();
      message.success("Welcome back.");
      const safeNext =
        nextPath.startsWith("/") && !nextPath.startsWith("//") ? nextPath : null;
      if (data.user?.mustChangePassword) {
        router.replace(
          `/dashboard/account/password?required=1${
            safeNext ? `&next=${encodeURIComponent(safeNext)}` : ""
          }`,
        );
      } else if (data.user?.profileType === "STUDENT") {
        // Inside Safe Exam Browser students come back to the /seb pages.
        router.replace(
          safeNext?.startsWith("/seb") ? safeNext : "/dashboard/student",
        );
      } else if (data.onboarding?.showWizard) {
        router.replace("/onboarding");
      } else {
        router.replace(nextPath.startsWith("/") ? nextPath : "/dashboard");
      }
    } catch (e) {
      const code = getApiErrorCode(e);
      if (
        code &&
        (PENDING_APPROVAL_CODES.has(code) || BLOCKED_CODES.has(code))
      ) {
        setLoginErrorCode(code);
      } else {
        message.error(getApiErrorMessage(e, "Login failed."));
      }
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="flex min-h-screen items-center justify-center bg-neutral-50 px-4">
      <Card className="w-full max-w-md shadow-md">
        <div className="mb-6 text-center">
          <div className="mx-auto mb-3 flex h-12 w-12 items-center justify-center rounded-full bg-teal-100 text-teal-700">
            <KeyOutlined className="text-xl" />
          </div>
          <Typography.Title level={3} className="!mb-1">
            Sign in
          </Typography.Title>
          <Typography.Text type="secondary">
            {mode === "student"
              ? "Use your school code and admission number."
              : "Use your school email and password."}
          </Typography.Text>
        </div>

        <LoginStatusAlert code={statusCode} />

        <Tabs
          activeKey={mode}
          onChange={(key) => {
            setMode(key as "staff" | "student");
            setLoginErrorCode(null);
          }}
          centered
          items={[
            { key: "staff", label: "Staff & parents" },
            { key: "student", label: "Student" },
          ]}
        />

        {mode === "staff" ? (
          <Form
            key="staff"
            layout="vertical"
            requiredMark={false}
            onFinish={(values: { email: string; password: string }) =>
              submit(() => login.mutateAsync(values))
            }
          >
            <Form.Item
              name="email"
              label="Email"
              rules={[{ required: true, type: "email" }]}
            >
              <Input placeholder="principal@school.com" size="large" />
            </Form.Item>
            <Form.Item
              name="password"
              label="Password"
              rules={[{ required: true, message: "Password required" }]}
            >
              <Input.Password size="large" />
            </Form.Item>
            <Form.Item>
              <Button
                type="primary"
                htmlType="submit"
                block
                size="large"
                loading={loading}
              >
                Sign in
              </Button>
            </Form.Item>
          </Form>
        ) : (
          <Form
            key="student"
            layout="vertical"
            requiredMark={false}
            onFinish={(values: {
              schoolCode: string;
              admissionNumber: string;
              password: string;
            }) =>
              submit(() =>
                studentLogin.mutateAsync({
                  schoolCode: values.schoolCode.trim(),
                  admissionNumber: values.admissionNumber.trim(),
                  password: values.password,
                }),
              )
            }
          >
            <Form.Item
              name="schoolCode"
              label="School code"
              rules={[{ required: true, message: "School code required" }]}
            >
              <Input placeholder="e.g. GREENHILL" size="large" />
            </Form.Item>
            <Form.Item
              name="admissionNumber"
              label="Admission number"
              rules={[{ required: true, message: "Admission number required" }]}
            >
              <Input placeholder="ADM-2026-0001" size="large" />
            </Form.Item>
            <Form.Item
              name="password"
              label="Password"
              rules={[{ required: true, message: "Password required" }]}
              extra="First time? Use the temporary password from your school."
            >
              <Input.Password size="large" />
            </Form.Item>
            <Form.Item>
              <Button
                type="primary"
                htmlType="submit"
                block
                size="large"
                loading={loading}
              >
                Sign in as student
              </Button>
            </Form.Item>
          </Form>
        )}

        <Typography.Text type="secondary" className="block text-center">
          New school?{" "}
          <Link href="/register-school" className="font-medium text-teal-700">
            Register your school
          </Link>
        </Typography.Text>
      </Card>
    </div>
  );
}
