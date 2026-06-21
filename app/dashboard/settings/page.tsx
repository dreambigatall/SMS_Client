"use client";

import { DashboardPageHeader } from "@/components/dashboard/page-header";
import { getApiErrorMessage } from "@/lib/api-error";
import { PERMISSIONS } from "@/lib/constants";
import type { SessionUser } from "@/lib/session-user";
import { useUpdateAdmissionNumberSettings } from "@/store/serverstate/server/students/mutation";
import { admissionNumberSettingsQueryOptions } from "@/store/serverstate/server/students/queries";
import { getSessionUser } from "@/store/uistate/user-session";
import {
  IdcardOutlined,
  MailOutlined,
  NumberOutlined,
  SettingOutlined,
} from "@ant-design/icons";
import { useQuery } from "@tanstack/react-query";
import {
  Alert,
  App,
  Button,
  Card,
  Form,
  Input,
  InputNumber,
  Select,
  Space,
  Typography,
} from "antd";
import { startTransition, useEffect, useMemo, useState } from "react";

type AdmissionNumberFormValues = {
  prefix: string;
  separator?: string;
  yearMode: "NONE" | "CALENDAR_YEAR" | "ACADEMIC_YEAR";
  sequencePadding: number;
  resetPolicy: "NEVER" | "CALENDAR_YEAR" | "ACADEMIC_YEAR";
  nextSequence?: number;
};

function canManageAdmissionNumbers(user: SessionUser | null) {
  const permissions = user?.permissions ?? [];
  return (
    permissions.includes(PERMISSIONS.CREATE_STUDENT) ||
    permissions.includes(PERMISSIONS.EDIT_STUDENTS) ||
    permissions.includes(PERMISSIONS.MANAGE_ACADEMIC_YEARS)
  );
}

export default function DashboardSettingsPage() {
  const { message } = App.useApp();
  const [user, setUser] = useState<SessionUser | null>(null);
  const [form] = Form.useForm<AdmissionNumberFormValues>();

  useEffect(() => {
    startTransition(() => {
      setUser(getSessionUser());
    });
  }, []);

  const canEditAdmissionNumbers = useMemo(
    () => canManageAdmissionNumbers(user),
    [user],
  );

  const admissionSettingsQuery = useQuery({
    ...admissionNumberSettingsQueryOptions(),
    enabled: canEditAdmissionNumbers,
  });
  const updateAdmissionSettings = useUpdateAdmissionNumberSettings();

  useEffect(() => {
    const settings = admissionSettingsQuery.data;
    if (!settings) return;
    form.setFieldsValue({
      prefix: settings.prefix,
      separator: settings.separator,
      yearMode: settings.yearMode,
      sequencePadding: settings.sequencePadding,
      resetPolicy: settings.resetPolicy,
      nextSequence: settings.nextSequence,
    });
  }, [admissionSettingsQuery.data, form]);

  return (
    <div className="max-w-3xl">
      <DashboardPageHeader
        icon={<SettingOutlined />}
        title="Settings"
        description="Manage your account and school-level operating rules."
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

      <Card
        variant="outlined"
        className="mt-6 border-teal-900/10 bg-white/90 shadow-md shadow-teal-900/5"
        title={
          <span className="flex items-center gap-2 font-semibold">
            <NumberOutlined className="text-teal-700" />
            Admission number settings
          </span>
        }
      >
        {!canEditAdmissionNumbers ? (
          <Alert
            type="warning"
            showIcon
            message="You do not have permission to edit admission number settings."
          />
        ) : (
          <Form<AdmissionNumberFormValues>
            form={form}
            layout="vertical"
            initialValues={{
              prefix: "ADM",
              separator: "-",
              yearMode: "CALENDAR_YEAR",
              sequencePadding: 4,
              resetPolicy: "CALENDAR_YEAR",
              nextSequence: 1,
            }}
            onFinish={async (values) => {
              try {
                await updateAdmissionSettings.mutateAsync({
                  prefix: values.prefix,
                  separator: values.separator ?? "",
                  yearMode: values.yearMode,
                  sequencePadding: values.sequencePadding,
                  resetPolicy: values.resetPolicy,
                  nextSequence: values.nextSequence,
                });
                message.success("Admission number settings updated.");
              } catch (error) {
                message.error(
                  getApiErrorMessage(
                    error,
                    "Could not update admission number settings.",
                  ),
                );
              }
            }}
          >
            <Alert
              className="mb-4"
              type="info"
              showIcon
              message={`Current preview: ${
                admissionSettingsQuery.data?.preview ?? "ADM-2026-0001"
              }`}
              description="This controls the Generate Admission Number button during student registration. Existing manually entered admission numbers are still allowed if unique."
            />

            <div className="grid grid-cols-2 gap-3">
              <Form.Item
                name="prefix"
                label="Prefix"
                rules={[{ required: true }]}
              >
                <Input placeholder="ADM" maxLength={20} />
              </Form.Item>
              <Form.Item name="separator" label="Separator">
                <Input placeholder="-" maxLength={3} />
              </Form.Item>
            </div>

            <Form.Item
              name="yearMode"
              label="Year part"
              rules={[{ required: true }]}
            >
              <Select
                options={[
                  { value: "CALENDAR_YEAR", label: "Calendar year" },
                  { value: "ACADEMIC_YEAR", label: "Academic year" },
                  { value: "NONE", label: "No year" },
                ]}
              />
            </Form.Item>

            <div className="grid grid-cols-2 gap-3">
              <Form.Item
                name="sequencePadding"
                label="Sequence digits"
                rules={[{ required: true }]}
              >
                <InputNumber className="w-full" min={1} max={10} />
              </Form.Item>
              <Form.Item
                name="nextSequence"
                label="Next sequence"
                rules={[{ required: true }]}
              >
                <InputNumber className="w-full" min={1} />
              </Form.Item>
            </div>

            <Form.Item
              name="resetPolicy"
              label="Reset sequence"
              rules={[{ required: true }]}
            >
              <Select
                options={[
                  { value: "CALENDAR_YEAR", label: "Every calendar year" },
                  { value: "ACADEMIC_YEAR", label: "Every academic year" },
                  { value: "NEVER", label: "Never" },
                ]}
              />
            </Form.Item>

            <Button
              type="primary"
              htmlType="submit"
              loading={
                updateAdmissionSettings.isPending ||
                admissionSettingsQuery.isFetching
              }
              size="large"
            >
              Save admission settings
            </Button>
          </Form>
        )}
      </Card>
    </div>
  );
}
