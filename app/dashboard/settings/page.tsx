"use client";

import { DashboardPageHeader } from "@/components/dashboard/page-header";
import type { SessionUser } from "@/lib/session-user";
import { getSessionUser } from "@/store/uistate/user-session";
import { IdcardOutlined, MailOutlined, SettingOutlined } from "@ant-design/icons";
import { Card, Space, Typography } from "antd";
import { useEffect, useState, startTransition } from "react";

export default function DashboardSettingsPage() {
  const [user, setUser] = useState<SessionUser | null>(null);
  useEffect(() => {
    startTransition(() => {
      setUser(getSessionUser());
    });
  }, []);

  return (
    <div className="max-w-2xl">
      <DashboardPageHeader
        icon={<SettingOutlined />}
        title="Account settings"
        description="Profile editing can be extended with your API’s user profile endpoints."
      />

      <Card
        variant="outlined"
        className="border-teal-900/10 bg-white/90 shadow-md shadow-teal-900/5"
        title={
          <span className="flex items-center gap-2 font-semibold">
            <IdcardOutlined className="text-teal-700" />
            Session
          </span>
        }
      >
        <Space direction="vertical" size={4} className="w-full">
          <div className="flex flex-wrap items-center gap-2">
            <Typography.Text type="secondary">Signed in as</Typography.Text>
            <Typography.Text strong className="text-base text-neutral-900">
              {user?.firstName} {user?.lastName}
            </Typography.Text>
          </div>
          <Typography.Paragraph className="!mb-0 flex items-start gap-2 text-neutral-600">
            <MailOutlined className="mt-0.5 text-teal-700" />
            <span>{user?.email}</span>
          </Typography.Paragraph>
        </Space>
      </Card>
    </div>
  );
}
