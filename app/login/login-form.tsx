"use client";

import { useLogin } from "@/store/serverstate/server/auth/mutation";
import { getApiErrorMessage } from "@/lib/api-error";
import { KeyOutlined } from "@ant-design/icons";
import { App, Button, Card, Form, Input, Typography } from "antd";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { useState } from "react";

export function LoginForm() {
  const { message } = App.useApp();
  const router = useRouter();
  const searchParams = useSearchParams();
  const nextPath = searchParams.get("next") ?? "/dashboard";
  const login = useLogin();
  const [loading, setLoading] = useState(false);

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
            Use your school email and password.
          </Typography.Text>
        </div>

        <Form
          layout="vertical"
          requiredMark={false}
          onFinish={async (values: { email: string; password: string }) => {
            setLoading(true);
            try {
              await login.mutateAsync(values);
              message.success("Welcome back.");
              router.replace(nextPath.startsWith("/") ? nextPath : "/dashboard");
            } catch (e) {
              message.error(getApiErrorMessage(e, "Login failed."));
            } finally {
              setLoading(false);
            }
          }}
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
