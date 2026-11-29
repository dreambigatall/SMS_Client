"use client";

import { DashboardPageHeader } from "@/components/dashboard/page-header";
import { getApiErrorMessage } from "@/lib/api-error";
import {
  logout,
  useChangePassword,
  useLogoutAll,
} from "@/store/serverstate/server/auth/mutation";
import { getSessionUser } from "@/store/uistate/user-session";
import { LockOutlined } from "@ant-design/icons";
import { Alert, App, Button, Card, Divider, Form, Input, Typography } from "antd";
import { useRouter, useSearchParams } from "next/navigation";
import { Suspense } from "react";

const PASSWORD_RULE = /(?=.*[A-Za-z])(?=.*\d)/;

function ChangePasswordContent() {
  const { message } = App.useApp();
  const router = useRouter();
  const searchParams = useSearchParams();
  const required =
    searchParams.get("required") === "1" ||
    Boolean(getSessionUser()?.mustChangePassword);
  const changePassword = useChangePassword();
  const logoutAll = useLogoutAll();

  return (
    <div className="max-w-xl">
      <DashboardPageHeader
        icon={<LockOutlined />}
        title="Password & sessions"
        description="Change your password or sign out of every device."
      />

      {required ? (
        <Alert
          type="warning"
          showIcon
          className="mb-4"
          message="Choose a new password to continue"
          description="Your school gave you a temporary password. Set your own password before using the rest of the app."
        />
      ) : null}

      <Card variant="outlined">
        <Form
          layout="vertical"
          requiredMark={false}
          onFinish={async (values: {
            currentPassword: string;
            newPassword: string;
          }) => {
            try {
              const data = await changePassword.mutateAsync({
                currentPassword: values.currentPassword,
                newPassword: values.newPassword,
              });
              message.success("Password changed. Other devices were signed out.");
              const next = searchParams.get("next");
              router.replace(
                next && next.startsWith("/") && !next.startsWith("//")
                  ? next
                  : data.user?.profileType === "STUDENT"
                    ? "/dashboard/student"
                    : "/dashboard",
              );
            } catch (e) {
              message.error(getApiErrorMessage(e, "Could not change password."));
            }
          }}
        >
          <Form.Item
            name="currentPassword"
            label={required ? "Temporary password" : "Current password"}
            rules={[{ required: true, message: "Required" }]}
          >
            <Input.Password autoComplete="current-password" />
          </Form.Item>
          <Form.Item
            name="newPassword"
            label="New password"
            rules={[
              { required: true, message: "Required" },
              { min: 8, max: 72, message: "Use 8 to 72 characters" },
              {
                pattern: PASSWORD_RULE,
                message: "Include at least one letter and one number",
              },
            ]}
          >
            <Input.Password autoComplete="new-password" />
          </Form.Item>
          <Form.Item
            name="confirmPassword"
            label="Confirm new password"
            dependencies={["newPassword"]}
            rules={[
              { required: true, message: "Required" },
              ({ getFieldValue }) => ({
                validator(_, value) {
                  return !value || getFieldValue("newPassword") === value
                    ? Promise.resolve()
                    : Promise.reject(new Error("Passwords do not match"));
                },
              }),
            ]}
          >
            <Input.Password autoComplete="new-password" />
          </Form.Item>
          <Button
            type="primary"
            htmlType="submit"
            loading={changePassword.isPending}
          >
            Change password
          </Button>
        </Form>

        {!required ? (
          <>
            <Divider />
            <Typography.Paragraph type="secondary">
              Lost a device or signed in somewhere public? Sign out everywhere,
              including this browser.
            </Typography.Paragraph>
            <Button
              danger
              loading={logoutAll.isPending}
              onClick={async () => {
                try {
                  await logoutAll.mutateAsync();
                } finally {
                  router.replace("/login");
                }
              }}
            >
              Sign out of all devices
            </Button>
          </>
        ) : (
          <>
            <Divider />
            <Button
              type="link"
              className="!px-0"
              onClick={async () => {
                await logout();
                router.replace("/login");
              }}
            >
              Not you? Sign out
            </Button>
          </>
        )}
      </Card>
    </div>
  );
}

export default function ChangePasswordPage() {
  return (
    <Suspense fallback={null}>
      <ChangePasswordContent />
    </Suspense>
  );
}
