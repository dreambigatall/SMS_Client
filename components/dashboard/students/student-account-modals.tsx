"use client";

import {
  Badge,
  Button,
  confirm,
  CopyButton,
  DataTable,
  Descriptions,
  Form,
  FormInput,
  Modal,
  Notice,
  SelectField,
  Skeleton,
  toast,
  type Tone,
} from "@/components/ui";
import { getApiErrorMessage } from "@/lib/api-error";
import { sectionsQueryOptions } from "@/store/serverstate/server/academics/queries";
import {
  useBulkCreateStudentAccounts,
  useCreateStudentAccount,
  useResetStudentPassword,
  useUpdateStudentAccountStatus,
} from "@/store/serverstate/server/students/mutation";
import { studentAccountQueryOptions } from "@/store/serverstate/server/students/queries";
import { PrinterOutlined } from "@ant-design/icons";
import { useQuery } from "@tanstack/react-query";
import { useMemo, useState } from "react";

export type CredentialSlip = {
  name: string;
  admissionNumber: string;
  temporaryPassword: string;
};

const STATUS_TONE: Record<string, Tone> = {
  ACTIVE: "success",
  SUSPENDED: "warning",
  REVOKED: "danger",
};

function statusLabel(status: string) {
  return status.charAt(0) + status.slice(1).toLowerCase();
}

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
      onOpenChange={(next) => {
        if (!next) onClose();
      }}
      size="lg"
      footer={
        <>
          <CopyButton text={asText} size="md" done="Sign-in details copied">
            Copy all
          </CopyButton>
          <Button onClick={() => window.print()}>
            <PrinterOutlined aria-hidden="true" />
            Print
          </Button>
          <Button variant="primary" onClick={onClose}>
            Done
          </Button>
        </>
      }
    >
      <Notice tone="warning" className="mb-4">
        <strong>These passwords are shown only once.</strong> Give each student their details. They sign in on
        the Student tab and choose a new password the first time.
      </Notice>
      <DataTable<CredentialSlip>
        framed
        rowKey="admissionNumber"
        size="small"
        dataSource={slips}
        scroll={{ x: "max-content" }}
        columns={[
          { title: "Student", dataIndex: "name" },
          { title: "School code", key: "school", render: () => schoolCode ?? "—" },
          {
            title: "Admission no.",
            dataIndex: "admissionNumber",
            render: (v: string) => <code className="ui-code">{v}</code>,
          },
          {
            title: "Temporary password",
            dataIndex: "temporaryPassword",
            render: (v: string, row) => (
              <span className="inline-flex items-center gap-2">
                <code className="ui-code">{v}</code>
                <CopyButton
                  text={v}
                  variant="quiet"
                  label={`Copy ${row.name}'s password`}
                  done={`${row.name}'s password copied`}
                />
              </span>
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

/** The "create login" form: inside the modal so it starts empty each time. */
function CreateLoginForm({
  student,
  onCreated,
}: {
  student: StudentSummary;
  onCreated: (temporaryPassword?: string) => void;
}) {
  const [form] = Form.useForm<{ email?: string }>();
  const createAccount = useCreateStudentAccount();
  return (
    <Form
      form={form}
      layout="vertical"
      requiredMark={false}
      onFinish={async (values) => {
        try {
          const result = await createAccount.mutateAsync({
            studentId: student.id,
            body: values.email ? { email: values.email } : {},
          });
          toast.success("Login created.");
          onCreated(result.temporaryPassword ?? undefined);
        } catch (e) {
          toast.error(getApiErrorMessage(e, "Could not create the login."));
        }
      }}
    >
      <p className="mb-4 text-[var(--muted)]">
        This student has no login yet. They will sign in with your school code, their admission number and a
        temporary password.
      </p>
      <Form.Item
        name="email"
        label="Email (optional)"
        rules={[{ type: "email", message: "Enter a valid email address, or leave it empty" }]}
      >
        <FormInput type="email" placeholder="student@school.com" autoComplete="off" />
      </Form.Item>
      <div className="ui-modal-foot">
        <Button variant="primary" type="submit" disabled={createAccount.isPending}>
          {createAccount.isPending ? "Creating login…" : "Create login"}
        </Button>
      </div>
    </Form>
  );
}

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
  const accountQuery = useQuery({
    ...studentAccountQueryOptions(student?.id ?? ""),
    enabled: Boolean(student?.id),
  });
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
      toast.success(done);
    } catch (e) {
      throw new Error(getApiErrorMessage(e, "Could not update the login."));
    }
  };

  const askReset = () =>
    void confirm({
      title: "Issue a new temporary password?",
      description: `${name || "The student"} is signed out everywhere and must choose a new password.`,
      confirmLabel: "Reset password",
      pendingLabel: "Resetting…",
      action: async () => {
        if (!student) return;
        try {
          const result = await resetPassword.mutateAsync(student.id);
          if (result.temporaryPassword) onCredentials([toSlip(result.temporaryPassword)]);
          onClose();
        } catch (e) {
          throw new Error(getApiErrorMessage(e, "Could not reset the password."));
        }
      },
    });

  const askSuspend = () =>
    void confirm({
      title: "Suspend this login?",
      description: `${name || "The student"} can't sign in until you reactivate it.`,
      confirmLabel: "Suspend",
      pendingLabel: "Suspending…",
      danger: true,
      action: () => setStatus("SUSPENDED", "Login suspended."),
    });

  return (
    <Modal
      title={`Login: ${name || "Student"}`}
      open={Boolean(student)}
      onOpenChange={(next) => {
        if (!next) onClose();
      }}
    >
      {accountQuery.isPending ? (
        <Skeleton active />
      ) : account ? (
        <>
          <Descriptions
            column={1}
            size="small"
            bordered
            className="mb-4"
            items={[
              {
                key: "signin",
                label: "Signs in with",
                children: (
                  <>
                    Admission number <code className="ui-code">{account.admissionNumber}</code>
                  </>
                ),
              },
              { key: "email", label: "Email", children: account.email ?? "—" },
              {
                key: "status",
                label: "Status",
                children: (
                  <span className="inline-flex flex-wrap gap-1">
                    <Badge tone={STATUS_TONE[account.status] ?? "neutral"}>{statusLabel(account.status)}</Badge>
                    {account.mustChangePassword ? <Badge tone="info">Must change password</Badge> : null}
                  </span>
                ),
              },
            ]}
          />
          <div className="ui-modal-foot">
            <Button onClick={askReset}>Reset password</Button>
            {account.status === "ACTIVE" ? (
              <Button variant="danger" onClick={askSuspend}>
                Suspend
              </Button>
            ) : account.status === "SUSPENDED" ? (
              <Button
                disabled={updateStatus.isPending}
                onClick={() =>
                  setStatus("ACTIVE", "Login reactivated.").catch((e: Error) => toast.error(e.message))
                }
              >
                {updateStatus.isPending ? "Reactivating…" : "Reactivate"}
              </Button>
            ) : null}
          </div>
        </>
      ) : student ? (
        <CreateLoginForm
          student={student}
          onCreated={(temporaryPassword) => {
            if (temporaryPassword) onCredentials([toSlip(temporaryPassword)]);
            onClose();
          }}
        />
      ) : null}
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
  const [sectionId, setSectionId] = useState<string | null>(null);
  const sectionsQuery = useQuery({ ...sectionsQueryOptions(), enabled: open });
  const bulkCreate = useBulkCreateStudentAccounts();

  const options = useMemo(
    () =>
      (sectionsQuery.data ?? []).map((s) => ({
        value: s.id,
        label: [s.classLevel?.name, s.stream?.name, s.name].filter(Boolean).join(" · "),
      })),
    [sectionsQuery.data],
  );

  const close = () => {
    setSectionId(null);
    onClose();
  };

  const create = async () => {
    if (!sectionId) return;
    try {
      const data = await bulkCreate.mutateAsync({ sectionId });
      if (data.skipped.length) {
        toast.warning(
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
        toast.info("Everyone in this section already has a login.");
      }
      close();
    } catch (e) {
      toast.error(getApiErrorMessage(e, "Could not create logins."));
    }
  };

  return (
    <Modal
      title="Create student logins for a section"
      description="Creates a login for every student enrolled in the section who doesn't have one yet (up to 100 at a time)."
      open={open}
      onOpenChange={(next) => {
        if (!next) close();
      }}
      footer={
        <>
          <Button onClick={close}>Cancel</Button>
          <Button variant="primary" disabled={!sectionId || bulkCreate.isPending} onClick={create}>
            {bulkCreate.isPending ? "Creating logins…" : "Create logins"}
          </Button>
        </>
      }
    >
      <SelectField
        label="Section"
        placeholder={sectionsQuery.isPending ? "Loading sections…" : "Choose a section"}
        options={options}
        value={sectionId}
        onValueChange={setSectionId}
      />
    </Modal>
  );
}
