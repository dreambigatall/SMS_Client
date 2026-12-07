"use client";

import { Button, Form, FormPassword, Notice, PageHeader, Panel, toast } from "@/components/ui";
import { getApiErrorMessage } from "@/lib/api-error";
import {
  logout,
  useChangePassword,
  useLogoutAll,
} from "@/store/serverstate/server/auth/mutation";
import { getSessionUser } from "@/store/uistate/user-session";
import { LockOutlined } from "@ant-design/icons";
import { useRouter, useSearchParams } from "next/navigation";
import { Suspense } from "react";

const PASSWORD_RULE = /(?=.*[A-Za-z])(?=.*\d)/;

function ChangePasswordContent() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const required =
    searchParams.get("required") === "1" ||
    Boolean(getSessionUser()?.mustChangePassword);
  const changePassword = useChangePassword();
  const logoutAll = useLogoutAll();

  return (
    <div className="max-w-xl">
      <PageHeader
        icon={<LockOutlined />}
        title="Password & sessions"
        description="Change your password or sign out of every device."
      />

      {required ? (
        <Notice tone="warning" className="mb-4">
          <strong>Choose a new password to continue.</strong> Your school gave you a temporary password. Set
          your own password before using the rest of the app.
        </Notice>
      ) : null}

      <Panel title="Change password">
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
              toast.success("Password changed. Other devices were signed out.");
              const next = searchParams.get("next");
              router.replace(
                next && next.startsWith("/") && !next.startsWith("//")
                  ? next
                  : data.user?.profileType === "STUDENT"
                    ? "/dashboard/student"
                    : "/dashboard",
              );
            } catch (e) {
              toast.error(getApiErrorMessage(e, "Could not change password."));
            }
          }}
        >
          <Form.Item
            name="currentPassword"
            label={required ? "Temporary password" : "Current password"}
            rules={[
              {
                required: true,
                message: required ? "Enter the temporary password" : "Enter your current password",
              },
            ]}
          >
            <FormPassword
              autoComplete="current-password"
              toggleLabel={required ? "Show temporary password" : "Show current password"}
            />
          </Form.Item>
          <Form.Item
            name="newPassword"
            label="New password"
            rules={[
              { required: true, message: "Enter a new password" },
              { min: 8, max: 72, message: "Use 8 to 72 characters" },
              {
                pattern: PASSWORD_RULE,
                message: "Include at least one letter and one number",
              },
            ]}
            extra="8 to 72 characters, with at least one letter and one number."
          >
            <FormPassword autoComplete="new-password" toggleLabel="Show new password" />
          </Form.Item>
          <Form.Item
            name="confirmPassword"
            label="Confirm new password"
            dependencies={["newPassword"]}
            rules={[
              { required: true, message: "Type the new password again" },
              ({ getFieldValue }) => ({
                validator(_, value) {
                  return !value || getFieldValue("newPassword") === value
                    ? Promise.resolve()
                    : Promise.reject(new Error("Passwords do not match"));
                },
              }),
            ]}
          >
            <FormPassword autoComplete="new-password" toggleLabel="Show confirmed password" />
          </Form.Item>
          <Button variant="primary" type="submit" disabled={changePassword.isPending}>
            {changePassword.isPending ? "Changing password…" : "Change password"}
          </Button>
        </Form>
      </Panel>

      {!required ? (
        <Panel
          title="Sign out everywhere"
          description="Lost a device or signed in somewhere public? This signs out every device, including this browser."
        >
          <Button
            variant="danger"
            disabled={logoutAll.isPending}
            onClick={async () => {
              try {
                await logoutAll.mutateAsync();
              } finally {
                router.replace("/login");
              }
            }}
          >
            {logoutAll.isPending ? "Signing out…" : "Sign out of all devices"}
          </Button>
        </Panel>
      ) : (
        <p className="mt-4">
          <Button
            variant="quiet"
            onClick={async () => {
              await logout();
              router.replace("/login");
            }}
          >
            Not you? Sign out
          </Button>
        </p>
      )}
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
