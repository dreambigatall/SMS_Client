"use client";

import { useRegisterSchool } from "@/store/serverstate/server/school/mutation";
import { getApiErrorMessage } from "@/lib/api-error";
import { App, Button, Card, Form, Input, Typography } from "antd";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";

export default function RegisterSchoolPage() {
  const { message } = App.useApp();
  const router = useRouter();
  const register = useRegisterSchool();
  const [loading, setLoading] = useState(false);

  return (
    <div className="min-h-screen bg-neutral-50 py-12 px-4">
      <Card className="mx-auto max-w-2xl shadow-sm">
        <Typography.Title level={2} className="text-center">
          Register your school
        </Typography.Title>
        <Typography.Paragraph type="secondary" className="text-center">
          Creates your school (pending approval), super-admin role, and owner
          account.
        </Typography.Paragraph>

        <Form
          layout="vertical"
          requiredMark={false}
          className="mt-6"
          onFinish={async (values: {
            schoolName: string;
            schoolCode: string;
            contactEmail: string;
            ownerFirstName: string;
            ownerLastName: string;
            ownerPassword: string;
          }) => {
            setLoading(true);
            try {
              await register.mutateAsync(values);
              message.success(
                "School registered. Wait for platform approval, then sign in.",
              );
              router.push("/login");
            } catch (e) {
              message.error(getApiErrorMessage(e, "Registration failed."));
            } finally {
              setLoading(false);
            }
          }}
        >
          <Form.Item
            name="schoolName"
            label="School name"
            rules={[{ required: true }]}
          >
            <Input placeholder="Green Valley High School" size="large" />
          </Form.Item>
          <div className="grid gap-4 md:grid-cols-2">
            <Form.Item
              name="schoolCode"
              label="School code (unique)"
              rules={[{ required: true }]}
            >
              <Input placeholder="GVHS-101" />
            </Form.Item>
            <Form.Item
              name="contactEmail"
              label="Principal email"
              rules={[{ required: true, type: "email" }]}
            >
              <Input placeholder="principal@school.com" />
            </Form.Item>
          </div>
          <div className="grid gap-4 md:grid-cols-2">
            <Form.Item
              name="ownerFirstName"
              label="Principal first name"
              rules={[{ required: true }]}
            >
              <Input />
            </Form.Item>
            <Form.Item
              name="ownerLastName"
              label="Principal last name"
              rules={[{ required: true }]}
            >
              <Input />
            </Form.Item>
          </div>
          <Form.Item
            name="ownerPassword"
            label="Password"
            rules={[{ required: true, min: 8, message: "At least 8 characters" }]}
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
              Register school
            </Button>
          </Form.Item>
        </Form>

        <Typography.Text type="secondary" className="block text-center">
          Already have an account?{" "}
          <Link href="/login" className="text-teal-700">
            Sign in
          </Link>
        </Typography.Text>
      </Card>
    </div>
  );
}
