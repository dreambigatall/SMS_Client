"use client";

import { useRegisterWithCode } from "@/store/serverstate/server/auth/mutation";
import { getApiErrorMessage } from "@/lib/api-error";
import { KeyOutlined } from "@ant-design/icons";
import { App, Button, Card, Form, Input, Typography } from "antd";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";

export default function RegisterWithCodePage() {
  const { message } = App.useApp();
  const router = useRouter();
  const register = useRegisterWithCode();
  const [loading, setLoading] = useState(false);

  return (
    <div className="flex min-h-screen items-center justify-center bg-neutral-50 px-4 py-12">
      <Card className="w-full max-w-md shadow-md">
        <div className="mb-6 text-center">
          <div className="mx-auto mb-3 flex h-12 w-12 items-center justify-center rounded-full bg-brand-light text-brand">
            <KeyOutlined className="text-xl" />
          </div>
          <Typography.Title level={3} className="!mb-1">
            Join your school
          </Typography.Title>
          <Typography.Text type="secondary">
            Enter the invite code from your administrator.
          </Typography.Text>
        </div>

        <Form
          layout="vertical"
          requiredMark={false}
          onFinish={async (values: {
            inviteCode: string;
            email: string;
            password: string;
            firstName: string;
            lastName: string;
          }) => {
            setLoading(true);
            try {
              await register.mutateAsync(values);
              message.success(
                "Registration submitted. Wait for an admin to approve your account.",
              );
              router.push("/login");
            } catch (e) {
              message.error(getApiErrorMessage(e, "Could not complete registration."));
            } finally {
              setLoading(false);
            }
          }}
        >
          <Form.Item
            name="inviteCode"
            label="Invite code"
            rules={[{ required: true }]}
          >
            <Input
              placeholder="ABC-123"
              className="font-mono tracking-wider"
              size="large"
            />
          </Form.Item>
          <div className="grid grid-cols-2 gap-3">
            <Form.Item
              name="firstName"
              label="First name"
              rules={[{ required: true }]}
            >
              <Input />
            </Form.Item>
            <Form.Item
              name="lastName"
              label="Last name"
              rules={[{ required: true }]}
            >
              <Input />
            </Form.Item>
          </div>
          <Form.Item
            name="email"
            label="Email"
            rules={[{ required: true, type: "email" }]}
          >
            <Input />
          </Form.Item>
          <Form.Item
            name="password"
            label="Password"
            rules={[{ required: true, min: 8 }]}
          >
            <Input.Password />
          </Form.Item>
          <Form.Item>
            <Button
              type="primary"
              htmlType="submit"
              block
              size="large"
              loading={loading}
            >
              Complete registration
            </Button>
          </Form.Item>
        </Form>

        <Typography.Text type="secondary" className="block text-center">
          <Link href="/login">Back to sign in</Link>
        </Typography.Text>
      </Card>
    </div>
  );
}
