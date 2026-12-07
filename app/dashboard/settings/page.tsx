"use client";

import {
  Button,
  Descriptions,
  Form,
  FormInput,
  FormNumberInput,
  FormSelect,
  Notice,
  PageHeader,
  Panel,
  toast,
} from "@/components/ui";
import { getApiErrorMessage } from "@/lib/api-error";
import { PERMISSIONS } from "@/lib/constants";
import type { SessionUser } from "@/lib/session-user";
import { useUpdateAdmissionNumberSettings } from "@/store/serverstate/server/students/mutation";
import { admissionNumberSettingsQueryOptions } from "@/store/serverstate/server/students/queries";
import { getSessionUser } from "@/store/uistate/user-session";
import { IdcardOutlined, NumberOutlined, SettingOutlined } from "@ant-design/icons";
import { useQuery } from "@tanstack/react-query";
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
      <PageHeader
        icon={<SettingOutlined />}
        title="Settings"
        description="Manage your account and school-level operating rules."
      />

      <Panel title="Your account" icon={<IdcardOutlined />}>
        <Descriptions
          column={1}
          size="small"
          items={[
            {
              key: "name",
              label: "Signed in as",
              children: `${user?.firstName ?? ""} ${user?.lastName ?? ""}`.trim() || "—",
            },
            { key: "email", label: "Email", children: user?.email ?? "—" },
          ]}
        />
      </Panel>

      <Panel
        title="Admission numbers"
        icon={<NumberOutlined />}
        description="How the Generate admission number button builds numbers when you register a student."
      >
        {!canEditAdmissionNumbers ? (
          <Notice tone="warning">You don&apos;t have permission to change admission number settings.</Notice>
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
                toast.success("Admission number settings updated.");
              } catch (error) {
                toast.error(
                  getApiErrorMessage(
                    error,
                    "Could not update admission number settings.",
                  ),
                );
              }
            }}
          >
            <Notice tone="info" className="mb-4">
              Next number: <strong>{admissionSettingsQuery.data?.preview ?? "ADM-2026-0001"}</strong>. You can
              still type a number by hand, as long as no other student has it.
            </Notice>

            <div className="grid gap-x-3 sm:grid-cols-2">
              <Form.Item
                name="prefix"
                label="Prefix"
                rules={[{ required: true, message: "Enter a prefix" }]}
              >
                <FormInput placeholder="ADM" maxLength={20} />
              </Form.Item>
              <Form.Item name="separator" label="Separator">
                <FormInput placeholder="-" maxLength={3} />
              </Form.Item>
            </div>

            <Form.Item
              name="yearMode"
              label="Year part"
              rules={[{ required: true, message: "Choose the year part" }]}
            >
              <FormSelect
                options={[
                  { value: "CALENDAR_YEAR", label: "Calendar year" },
                  { value: "ACADEMIC_YEAR", label: "Academic year" },
                  { value: "NONE", label: "No year" },
                ]}
              />
            </Form.Item>

            <div className="grid gap-x-3 sm:grid-cols-2">
              <Form.Item
                name="sequencePadding"
                label="Sequence digits"
                rules={[{ required: true, message: "Enter how many digits" }]}
              >
                <FormNumberInput min={1} max={10} />
              </Form.Item>
              <Form.Item
                name="nextSequence"
                label="Next sequence"
                rules={[{ required: true, message: "Enter the next sequence number" }]}
              >
                <FormNumberInput min={1} />
              </Form.Item>
            </div>

            <Form.Item
              name="resetPolicy"
              label="Reset sequence"
              rules={[{ required: true, message: "Choose when the sequence resets" }]}
            >
              <FormSelect
                options={[
                  { value: "CALENDAR_YEAR", label: "Every calendar year" },
                  { value: "ACADEMIC_YEAR", label: "Every academic year" },
                  { value: "NEVER", label: "Never" },
                ]}
              />
            </Form.Item>

            <Button
              variant="primary"
              type="submit"
              disabled={updateAdmissionSettings.isPending || admissionSettingsQuery.isFetching}
            >
              {updateAdmissionSettings.isPending ? "Saving…" : "Save admission settings"}
            </Button>
          </Form>
        )}
      </Panel>
    </div>
  );
}
