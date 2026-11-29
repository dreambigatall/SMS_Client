"use client";

import { getApiErrorMessage } from "@/lib/api-error";
import { sectionsQueryOptions } from "@/store/serverstate/server/academics/queries";
import {
  useBulkCreateStudentAccounts,
  useCreateStudentAccount,
  useResetStudentPassword,
  useUpdateStudentAccountStatus,
} from "@/store/serverstate/server/students/mutation";
import { studentAccountQueryOptions } from "@/store/serverstate/server/students/queries";
import { CopyOutlined, PrinterOutlined } from "@ant-design/icons";
import { useQuery } from "@tanstack/react-query";
import {
  Alert,
  App,
  Button,
  Descriptions,
  Form,
  Input,
  Modal,
  Popconfirm,
  Select,
  Skeleton,
  Space,
  Table,
  Tag,
  Typography,
} from "antd";
import { useMemo, useState } from "react";

export type CredentialSlip = {
  name: string;
  admissionNumber: string;
  temporaryPassword: string;
};

const STATUS_COLOR: Record<string, string> = {
  ACTIVE: "green",
  SUSPENDED: "orange",
  REVOKED: "red",
};

/**
 * Shows freshly issued temporary passwords exactly once. Nothing here is
 * stored; closing the modal discards the passwords.
 */
export function CredentialsModal({
  open,
  schoolCode,
  slips,
  onClose,
}: {
  open: boolean;
  schoolCode?: string;
  slips: CredentialSlip[];
  onClose: () => void;
}) {
  const { message } = App.useApp();
  const asText = slips
    .map(
      (s) =>
        `${s.name}\tSchool code: ${schoolCode ?? "-"}\tAdmission: ${s.admissionNumber}\tTemporary password: ${s.temporaryPassword}`,
    )
    .join("\n");

  return (
    <Modal
      title="Student sign-in details"
      open={open}
      onCancel={onClose}
      width={760}
      footer={[
        <Button
          key="copy"
          icon={<CopyOutlined />}
          onClick={async () => {
            await navigator.clipboard.writeText(asText);
            message.success("Copied.");
          }}
        >
          Copy all
        </Button>,
        <Button
          key="print"
          icon={<PrinterOutlined />}
          onClick={() => window.print()}
        >
          Print
        </Button>,
        <Button key="done" type="primary" onClick={onClose}>
          Done
        </Button>,
      ]}
    >
      <Alert
        type="warning"
        showIcon
        className="mb-4"
        message="These passwords are shown only once"
        description="Give each student their details. They sign in on the Student tab and must choose a new password the first time."
      />
      <Table<CredentialSlip>
        rowKey="admissionNumber"
        size="small"
        pagination={false}
        dataSource={slips}
        columns={[
          { title: "Student", dataIndex: "name" },
          { title: "School code", render: () => schoolCode ?? "—" },
          {
            title: "Admission no.",
            dataIndex: "admissionNumber",
            render: (v: string) => <Typography.Text code>{v}</Typography.Text>,
          },
          {
            title: "Temporary password",
            dataIndex: "temporaryPassword",
            render: (v: string) => (
              <Typography.Text code copyable>
                {v}
              </Typography.Text>
            ),
          },
        ]}
      />
    </Modal>
  );
}

type StudentSummary = {
  id: string;
  firstName?: string;
  lastName?: string;
  admissionNumber?: string;
};

/** Create / reset / suspend the login of one student. */
export function StudentAccountModal({
  student,
  onClose,
  onCredentials,
}: {
  student: StudentSummary | null;
  onClose: () => void;
  onCredentials: (slips: CredentialSlip[]) => void;
}) {
  const { message } = App.useApp();
  const [form] = Form.useForm<{ email?: string }>();
  const accountQuery = useQuery({
    ...studentAccountQueryOptions(student?.id ?? ""),
    enabled: Boolean(student?.id),
  });
  const createAccount = useCreateStudentAccount();
  const resetPassword = useResetStudentPassword();
  const updateStatus = useUpdateStudentAccountStatus();

  const name = `${student?.firstName ?? ""} ${student?.lastName ?? ""}`.trim();
  const account = accountQuery.data;

  const toSlip = (temporaryPassword: string): CredentialSlip => ({
    name,
    admissionNumber: student?.admissionNumber ?? "",
    temporaryPassword,
  });

  const setStatus = async (status: "ACTIVE" | "SUSPENDED", done: string) => {
    if (!student) return;
    try {
      await updateStatus.mutateAsync({ studentId: student.id, status });
      message.success(done);
    } catch (e) {
      message.error(getApiErrorMessage(e, "Could not update the login."));
    }
  };

  return (
    <Modal
      title={`Login account — ${name || "Student"}`}
      open={Boolean(student)}
      onCancel={onClose}
      footer={null}
      destroyOnHidden
    >
      {accountQuery.isPending ? (
        <Skeleton active />
      ) : account ? (
        <>
          <Descriptions column={1} size="small" bordered className="mb-4">
            <Descriptions.Item label="Signs in with">
              Admission number{" "}
              <Typography.Text code>{account.admissionNumber}</Typography.Text>
            </Descriptions.Item>
            <Descriptions.Item label="Email">
              {account.email ?? "—"}
            </Descriptions.Item>
            <Descriptions.Item label="Status">
              <Tag color={STATUS_COLOR[account.status] ?? "default"}>
                {account.status}
              </Tag>
              {account.mustChangePassword ? (
                <Tag color="blue">Must change password</Tag>
              ) : null}
            </Descriptions.Item>
          </Descriptions>
          <Space wrap>
            <Popconfirm
              title="Issue a new temporary password?"
              description="The student is signed out everywhere."
              onConfirm={async () => {
                if (!student) return;
                try {
                  const result = await resetPassword.mutateAsync(student.id);
                  if (result.temporaryPassword) {
                    onCredentials([toSlip(result.temporaryPassword)]);
                  }
                  onClose();
                } catch (e) {
                  message.error(
                    getApiErrorMessage(e, "Could not reset the password."),
                  );
                }
              }}
            >
              <Button loading={resetPassword.isPending}>Reset password</Button>
            </Popconfirm>
            {account.status === "ACTIVE" ? (
              <Popconfirm
                title="Suspend this login?"
                description="The student can't sign in until you reactivate it."
                onConfirm={() => setStatus("SUSPENDED", "Login suspended.")}
              >
                <Button danger loading={updateStatus.isPending}>
                  Suspend
                </Button>
              </Popconfirm>
            ) : account.status === "SUSPENDED" ? (
              <Button
                loading={updateStatus.isPending}
                onClick={() => setStatus("ACTIVE", "Login reactivated.")}
              >
                Reactivate
              </Button>
            ) : null}
          </Space>
        </>
      ) : (
        <Form
          form={form}
          layout="vertical"
          onFinish={async (values) => {
            if (!student) return;
            try {
              const result = await createAccount.mutateAsync({
                studentId: student.id,
                body: values.email ? { email: values.email } : {},
              });
              if (result.temporaryPassword) {
                onCredentials([toSlip(result.temporaryPassword)]);
              }
              message.success("Login created.");
              onClose();
            } catch (e) {
              message.error(getApiErrorMessage(e, "Could not create the login."));
            }
          }}
        >
          <Typography.Paragraph type="secondary">
            This student has no login yet. They will sign in with your school
            code, their admission number and a temporary password.
          </Typography.Paragraph>
          <Form.Item
            name="email"
            label="Email (optional)"
            rules={[{ type: "email" }]}
          >
            <Input placeholder="student@school.com" />
          </Form.Item>
          <Button
            type="primary"
            htmlType="submit"
            loading={createAccount.isPending}
          >
            Create login
          </Button>
        </Form>
      )}
    </Modal>
  );
}

/** Creates logins for every enrolled student in a section who lacks one. */
export function BulkStudentAccountsModal({
  open,
  onClose,
  onCredentials,
  nameForStudent,
}: {
  open: boolean;
  onClose: () => void;
  onCredentials: (slips: CredentialSlip[]) => void;
  nameForStudent: (studentId: string) => string | undefined;
}) {
  const { message } = App.useApp();
  const [sectionId, setSectionId] = useState<string>();
  const sectionsQuery = useQuery({ ...sectionsQueryOptions(), enabled: open });
  const bulkCreate = useBulkCreateStudentAccounts();

  const options = useMemo(
    () =>
      (sectionsQuery.data ?? []).map((s) => ({
        value: s.id,
        label: [s.classLevel?.name, s.stream?.name, s.name]
          .filter(Boolean)
          .join(" · "),
      })),
    [sectionsQuery.data],
  );

  return (
    <Modal
      title="Create student logins for a section"
      open={open}
      onCancel={onClose}
      okText="Create logins"
      okButtonProps={{ disabled: !sectionId, loading: bulkCreate.isPending }}
      onOk={async () => {
        if (!sectionId) return;
        try {
          const data = await bulkCreate.mutateAsync({ sectionId });
          if (data.skipped.length) {
            message.warning(
              `${data.skipped.length} student(s) were skipped (${[
                ...new Set(data.skipped.map((s) => s.reason)),
              ].join(", ")}).`,
            );
          }
          if (data.created.length) {
            onCredentials(
              data.created.map((c) => ({
                name: nameForStudent(c.studentId) ?? c.admissionNumber,
                admissionNumber: c.admissionNumber,
                temporaryPassword: c.temporaryPassword,
              })),
            );
          } else if (!data.skipped.length) {
            message.info("Everyone in this section already has a login.");
          }
          onClose();
        } catch (e) {
          message.error(getApiErrorMessage(e, "Could not create logins."));
        }
      }}
      destroyOnHidden
    >
      <Typography.Paragraph type="secondary">
        Creates a login for every student enrolled in the section who
        doesn&apos;t have one yet (up to 100 at a time).
      </Typography.Paragraph>
      <Select
        className="w-full"
        placeholder="Select section"
        options={options}
        loading={sectionsQuery.isFetching}
        value={sectionId}
        onChange={setSectionId}
        showSearch
        optionFilterProp="label"
      />
    </Modal>
  );
}
