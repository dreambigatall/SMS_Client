"use client";

import {
  Button,
  confirm,
  DataTable,
  Form,
  FormDate,
  FormInput,
  FormSelect,
  Modal,
  PageHeader,
  Panel,
  toast,
} from "@/components/ui";
import { PERMISSIONS } from "@/lib/constants";
import { getApiErrorMessage } from "@/lib/api-error";
import {
  useCreateStudent,
  useDeleteStudent,
  useGenerateAdmissionNumber,
} from "@/store/serverstate/server/students/mutation";
import {
  studentKeys,
  studentsListQueryOptions,
} from "@/store/serverstate/server/students/queries";
import {
  academicStreamsQueryOptions,
  academicYearsQueryOptions,
  classLevelsQueryOptions,
} from "@/store/serverstate/server/academics/queries";
import { getSessionUser } from "@/store/uistate/user-session";
import {
  BulkStudentAccountsModal,
  CredentialsModal,
  StudentAccountModal,
  type CredentialSlip,
} from "@/components/dashboard/students/student-account-modals";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { IdcardOutlined, KeyOutlined, PlusOutlined } from "@ant-design/icons";
import dayjs from "dayjs";
import { useEffect, useMemo, useState, startTransition } from "react";

type StudentRow = {
  id: string;
  firstName?: string;
  lastName?: string;
  admissionNumber?: string;
  gender?: string;
  dateOfBirth?: string;
  entryAcademicYearId?: string | null;
  entryClassLevelId?: string | null;
  entryStreamId?: string | null;
  entryAcademicYear?: { id: string; name?: string } | null;
  entryClassLevel?: { id: string; name?: string } | null;
  entryStream?: { id: string; name?: string } | null;
};

type EnrollValues = {
  firstName: string;
  lastName: string;
  admissionNumber: string;
  gender: string;
  dateOfBirth: string;
  enrollmentDate: string;
  entryAcademicYearId: string;
  entryClassLevelId: string;
  entryStreamId?: string | null;
};

const studentName = (s: Pick<StudentRow, "firstName" | "lastName">) =>
  `${s.firstName ?? ""} ${s.lastName ?? ""}`.trim();

/** The enrol form. It lives inside the modal, so it starts empty each time the modal opens. */
function EnrollStudentForm({ onDone }: { onDone: () => void }) {
  const qc = useQueryClient();
  const [form] = Form.useForm<EnrollValues>();
  const createStudent = useCreateStudent();
  const generateAdmissionNumber = useGenerateAdmissionNumber();
  const selectedClassLevelId = Form.useWatch("entryClassLevelId", form);

  const yearsQuery = useQuery(academicYearsQueryOptions());
  const levelsQuery = useQuery(classLevelsQueryOptions());
  const streamsQuery = useQuery({
    ...academicStreamsQueryOptions(selectedClassLevelId ?? undefined),
    enabled: Boolean(selectedClassLevelId),
  });

  const yearOptions = useMemo(
    () =>
      (yearsQuery.data ?? []).map((year) => ({
        value: year.id,
        label: year.isCurrent ? `${year.name} (current)` : year.name,
      })),
    [yearsQuery.data],
  );
  const levelOptions = useMemo(
    () => (levelsQuery.data ?? []).map((level) => ({ value: level.id, label: level.name })),
    [levelsQuery.data],
  );
  const streamOptions = useMemo(
    () => [
      { value: "", label: "No stream" },
      ...(streamsQuery.data ?? []).map((stream) => ({ value: stream.id, label: stream.name })),
    ],
    [streamsQuery.data],
  );

  return (
    <Form<EnrollValues>
      form={form}
      layout="vertical"
      requiredMark={false}
      initialValues={{ enrollmentDate: dayjs().format("YYYY-MM-DD") }}
      onValuesChange={(changed) => {
        // A different grade has different streams: clear the stream.
        if ("entryClassLevelId" in changed) form.setFieldValue("entryStreamId", null);
      }}
      onFinish={async (values) => {
        try {
          await createStudent.mutateAsync({
            firstName: values.firstName,
            lastName: values.lastName,
            admissionNumber: values.admissionNumber,
            gender: values.gender,
            dateOfBirth: values.dateOfBirth,
            enrollmentDate: values.enrollmentDate,
            entryAcademicYearId: values.entryAcademicYearId,
            entryClassLevelId: values.entryClassLevelId,
            entryStreamId: values.entryStreamId || undefined,
          });
          toast.success(`${values.firstName} ${values.lastName} is enrolled.`);
          void qc.invalidateQueries({ queryKey: studentKeys.all });
          onDone();
        } catch (e) {
          toast.error(getApiErrorMessage(e, "Could not enrol the student."));
        }
      }}
    >
      <div className="grid gap-x-3 sm:grid-cols-2">
        <Form.Item name="firstName" label="First name" rules={[{ required: true, message: "Enter a first name" }]}>
          <FormInput autoComplete="off" />
        </Form.Item>
        <Form.Item name="lastName" label="Last name" rules={[{ required: true, message: "Enter a last name" }]}>
          <FormInput autoComplete="off" />
        </Form.Item>
      </div>
      <Form.Item
        label="Admission number"
        htmlFor="admissionNumber"
        required
        extra="Type an existing number, or generate the next one from your school's settings."
      >
        <div className="ui-input-row">
          <Form.Item
            name="admissionNumber"
            noStyle
            rules={[{ required: true, message: "Enter or generate an admission number" }]}
          >
            <FormInput placeholder="ADM-2026-0001" />
          </Form.Item>
          <Button
            type="button"
            disabled={generateAdmissionNumber.isPending}
            onClick={async () => {
              try {
                const result = await generateAdmissionNumber.mutateAsync();
                form.setFieldValue("admissionNumber", result.admissionNumber);
                void form.validateFields(["admissionNumber"]);
              } catch (e) {
                toast.error(getApiErrorMessage(e, "Could not generate an admission number."));
              }
            }}
          >
            {generateAdmissionNumber.isPending ? "Generating…" : "Generate"}
          </Button>
        </div>
      </Form.Item>
      <Form.Item name="gender" label="Gender" rules={[{ required: true, message: "Choose a gender" }]}>
        <FormSelect
          placeholder="Choose"
          options={[
            { value: "Male", label: "Male" },
            { value: "Female", label: "Female" },
            { value: "Other", label: "Other" },
          ]}
        />
      </Form.Item>
      <div className="grid gap-x-3 sm:grid-cols-2">
        <Form.Item
          name="dateOfBirth"
          label="Date of birth"
          rules={[{ required: true, message: "Enter the date of birth" }]}
        >
          <FormDate max={dayjs().format("YYYY-MM-DD")} calendarLabel="Choose date of birth" />
        </Form.Item>
        <Form.Item
          name="enrollmentDate"
          label="Enrolment date"
          rules={[{ required: true, message: "Enter the enrolment date" }]}
        >
          <FormDate calendarLabel="Choose enrolment date" />
        </Form.Item>
      </div>
      <Form.Item
        name="entryAcademicYearId"
        label="Academic year"
        rules={[{ required: true, message: "Choose the academic year" }]}
      >
        <FormSelect options={yearOptions} placeholder={yearsQuery.isPending ? "Loading years…" : "Choose a year"} />
      </Form.Item>
      <div className="grid gap-x-3 sm:grid-cols-2">
        <Form.Item name="entryClassLevelId" label="Grade" rules={[{ required: true, message: "Choose the grade" }]}>
          <FormSelect
            options={levelOptions}
            placeholder={levelsQuery.isPending ? "Loading grades…" : "Choose a grade"}
          />
        </Form.Item>
        <Form.Item name="entryStreamId" label="Stream (optional)">
          <FormSelect
            options={streamOptions}
            disabled={!selectedClassLevelId}
            placeholder={selectedClassLevelId ? "No stream" : "Choose a grade first"}
          />
        </Form.Item>
      </div>
      <div className="ui-modal-foot">
        <Button type="button" onClick={onDone}>
          Cancel
        </Button>
        <Button variant="primary" type="submit" disabled={createStudent.isPending}>
          {createStudent.isPending ? "Enrolling…" : "Enrol student"}
        </Button>
      </div>
    </Form>
  );
}

export default function DashboardStudentsPage() {
  const qc = useQueryClient();
  const [open, setOpen] = useState(false);
  const [canCreate, setCanCreate] = useState(false);
  const [canManageAccounts, setCanManageAccounts] = useState(false);
  const [schoolCode, setSchoolCode] = useState<string>();
  const [accountStudent, setAccountStudent] = useState<StudentRow | null>(
    null,
  );
  const [bulkOpen, setBulkOpen] = useState(false);
  const [slips, setSlips] = useState<CredentialSlip[]>([]);

  useEffect(() => {
    const u = getSessionUser();
    startTransition(() => {
      setCanCreate(
        Boolean(u?.permissions?.includes(PERMISSIONS.CREATE_STUDENT)),
      );
      setCanManageAccounts(
        Boolean(u?.permissions?.includes(PERMISSIONS.MANAGE_STUDENT_ACCOUNTS)),
      );
      setSchoolCode(u?.schoolCode);
    });
  }, []);

  const studentsQuery = useQuery(studentsListQueryOptions());
  const deleteStudent = useDeleteStudent();

  const rows = useMemo(
    () => (studentsQuery.data?.data ?? []) as StudentRow[],
    [studentsQuery.data],
  );
  const confirmDelete = (row: StudentRow) =>
    void confirm({
      title: `Remove ${studentName(row) || "this student"}?`,
      description: "They leave the student directory. Students with enrolments or marks may not be removable.",
      confirmLabel: "Remove",
      pendingLabel: "Removing…",
      danger: true,
      action: async () => {
        try {
          await deleteStudent.mutateAsync(row.id);
          toast.success(`${studentName(row) || "Student"} removed.`);
          void qc.invalidateQueries({ queryKey: studentKeys.all });
        } catch (e) {
          throw new Error(getApiErrorMessage(e, "Could not remove the student."));
        }
      },
    });

  return (
    <div>
      <PageHeader
        icon={<IdcardOutlined />}
        title="Students"
        description="Your school's student directory: admission numbers, registered grade and logins."
        actions={
          canCreate || canManageAccounts ? (
            <>
              {canManageAccounts ? (
                <Button onClick={() => setBulkOpen(true)}>
                  <KeyOutlined aria-hidden="true" />
                  Create logins for a section
                </Button>
              ) : null}
              {canCreate ? (
                <Button variant="primary" onClick={() => setOpen(true)}>
                  <PlusOutlined aria-hidden="true" />
                  Enrol student
                </Button>
              ) : null}
            </>
          ) : null
        }
      />

      <Panel flush>
        <DataTable<StudentRow>
          rowKey="id"
          loading={studentsQuery.isPending}
          dataSource={rows}
          emptyText="No students in the directory yet."
          pagination={{
            pageSize: studentsQuery.data?.meta.limit ?? 20,
            total: studentsQuery.data?.meta.total ?? rows.length,
            hideOnSinglePage: true,
          }}
          scroll={{ x: "max-content" }}
          columns={[
            {
              title: "Admission no.",
              dataIndex: "admissionNumber",
              render: (t: string) => (t ? <code className="ui-code">{t}</code> : "—"),
            },
            {
              title: "Name",
              key: "name",
              render: (_, s) => <strong>{studentName(s) || "—"}</strong>,
            },
            {
              title: "Gender",
              dataIndex: "gender",
              render: (g: string | undefined) => g ?? "—",
            },
            {
              title: "Registered grade",
              key: "entryClassLevel",
              render: (_, row) => row.entryClassLevel?.name ?? row.entryClassLevelId ?? "Not set",
            },
            {
              title: "Registered stream",
              key: "entryStream",
              render: (_, row) => row.entryStream?.name ?? "—",
            },
            {
              title: "Date of birth",
              dataIndex: "dateOfBirth",
              render: (d: string | undefined) => (d ? dayjs(d).format("MMM D, YYYY") : "—"),
            },
            {
              title: <span className="sr-only">Actions</span>,
              key: "actions",
              align: "right",
              render: (_, row) => (
                <div className="ui-row-actions">
                  {canManageAccounts ? (
                    <Button
                      size="sm"
                      variant="quiet"
                      aria-label={`Login for ${studentName(row) || "student"}`}
                      onClick={() => setAccountStudent(row)}
                    >
                      Login
                    </Button>
                  ) : null}
                  <Button
                    size="sm"
                    variant="quiet"
                    className="ui-danger-text"
                    aria-label={`Remove ${studentName(row) || "student"}`}
                    onClick={() => confirmDelete(row)}
                  >
                    Remove
                  </Button>
                </div>
              ),
            },
          ]}
        />
      </Panel>

      <Modal
        title="Enrol student"
        description="Add a student to your school's directory."
        open={open}
        onOpenChange={setOpen}
        size="lg"
      >
        <EnrollStudentForm onDone={() => setOpen(false)} />
      </Modal>
      <StudentAccountModal
        student={accountStudent}
        onClose={() => setAccountStudent(null)}
        onCredentials={setSlips}
      />
      <BulkStudentAccountsModal
        open={bulkOpen}
        onClose={() => setBulkOpen(false)}
        onCredentials={setSlips}
        nameForStudent={(id) => {
          const row = rows.find((r) => r.id === id);
          return row ? studentName(row) : undefined;
        }}
      />
      <CredentialsModal
        open={slips.length > 0}
        schoolCode={schoolCode}
        slips={slips}
        onClose={() => setSlips([])}
      />
    </div>
  );
}
