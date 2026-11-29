"use client";

import { DashboardPageHeader } from "@/components/dashboard/page-header";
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
import {
  App,
  Button,
  Card,
  DatePicker,
  Empty,
  Form,
  Input,
  Modal,
  Popconfirm,
  Select,
  Space,
  Table,
  Typography,
} from "antd";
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

export default function DashboardStudentsPage() {
  const { message } = App.useApp();
  const qc = useQueryClient();
  const [open, setOpen] = useState(false);
  const [form] = Form.useForm();
  const [canCreate, setCanCreate] = useState(false);
  const [canManageAccounts, setCanManageAccounts] = useState(false);
  const [schoolCode, setSchoolCode] = useState<string>();
  const [accountStudent, setAccountStudent] = useState<StudentRow | null>(
    null,
  );
  const [bulkOpen, setBulkOpen] = useState(false);
  const [slips, setSlips] = useState<CredentialSlip[]>([]);
  const selectedClassLevelId = Form.useWatch<string | undefined>(
    "entryClassLevelId",
    form,
  );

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
  const yearsQuery = useQuery(academicYearsQueryOptions());
  const levelsQuery = useQuery(classLevelsQueryOptions());
  const streamsQuery = useQuery({
    ...academicStreamsQueryOptions(selectedClassLevelId),
    enabled: Boolean(selectedClassLevelId),
  });
  const createStudent = useCreateStudent();
  const deleteStudent = useDeleteStudent();
  const generateAdmissionNumber = useGenerateAdmissionNumber();

  const rows = useMemo(
    () => (studentsQuery.data?.data ?? []) as StudentRow[],
    [studentsQuery.data],
  );
  const yearOptions = useMemo(
    () =>
      (yearsQuery.data ?? []).map((year) => ({
        value: year.id,
        label: year.isCurrent ? `${year.name} (Current)` : year.name,
      })),
    [yearsQuery.data],
  );
  const levelOptions = useMemo(
    () =>
      (levelsQuery.data ?? []).map((level) => ({
        value: level.id,
        label: level.name,
      })),
    [levelsQuery.data],
  );
  const streamOptions = useMemo(
    () =>
      (streamsQuery.data ?? []).map((stream) => ({
        value: stream.id,
        label: stream.name,
      })),
    [streamsQuery.data],
  );

  return (
    <div>
      <DashboardPageHeader
        icon={<IdcardOutlined />}
        title="Students"
        description="Directory for your school — admission numbers, enrollment, and guardian-ready records."
        extra={
          canCreate || canManageAccounts ? (
            <Space>
              {canManageAccounts ? (
                <Button
                  size="large"
                  icon={<KeyOutlined />}
                  onClick={() => setBulkOpen(true)}
                >
                  Create logins for a section
                </Button>
              ) : null}
              {canCreate ? (
                <Button
                  type="primary"
                  size="large"
                  icon={<PlusOutlined />}
                  onClick={() => setOpen(true)}
                >
                  Enroll student
                </Button>
              ) : null}
            </Space>
          ) : null
        }
      />

      <Card
        variant="outlined"
        className="overflow-hidden border-teal-900/10 bg-white/90 shadow-md shadow-teal-900/5"
        styles={{ body: { padding: 0 } }}
      >
        <Table<StudentRow>
          rowKey="id"
          loading={studentsQuery.isPending}
          dataSource={rows}
          pagination={{
            pageSize: studentsQuery.data?.meta.limit ?? 20,
            total: studentsQuery.data?.meta.total ?? rows.length,
          }}
          size="middle"
          scroll={{ x: "max-content" }}
          locale={{
            emptyText: (
              <Empty
                image={Empty.PRESENTED_IMAGE_SIMPLE}
                description="No students in the directory yet"
              />
            ),
          }}
          columns={[
            {
              title: "Admission",
              dataIndex: "admissionNumber",
              ellipsis: true,
              render: (t: string) =>
                t ? (
                  <Typography.Text code className="text-[13px]">
                    {t}
                  </Typography.Text>
                ) : (
                  <Typography.Text type="secondary">—</Typography.Text>
                ),
            },
            {
              title: "Name",
              key: "name",
              ellipsis: true,
              render: (_, s) => (
                <span className="font-medium text-neutral-900">
                  {`${s.firstName ?? ""} ${s.lastName ?? ""}`.trim() || "—"}
                </span>
              ),
            },
            {
              title: "Gender",
              dataIndex: "gender",
              render: (g: string | undefined) => g ?? "—",
            },
            {
              title: "Registered grade",
              key: "entryClassLevel",
              render: (_, row) =>
                row.entryClassLevel?.name ??
                row.entryClassLevelId ??
                "Not set",
            },
            {
              title: "Registered stream",
              key: "entryStream",
              render: (_, row) => row.entryStream?.name ?? "-",
            },
            {
              title: "Birth date",
              dataIndex: "dateOfBirth",
              ellipsis: true,
              render: (d: string | undefined) =>
                d ?? <Typography.Text type="secondary">—</Typography.Text>,
            },
            {
              title: "",
              key: "actions",
              width: canManageAccounts ? 180 : 120,
              fixed: "right" as const,
              render: (_, row) => (
                <Space size={0}>
                {canManageAccounts ? (
                  <Button
                    type="link"
                    size="small"
                    onClick={() => setAccountStudent(row)}
                  >
                    Login
                  </Button>
                ) : null}
                <Popconfirm
                  title="Remove this student?"
                  okButtonProps={{ loading: deleteStudent.isPending }}
                  onConfirm={async () => {
                    try {
                      await deleteStudent.mutateAsync(row.id);
                      message.success("Removed.");
                      void qc.invalidateQueries({ queryKey: studentKeys.all });
                    } catch (e) {
                      message.error(getApiErrorMessage(e, "Could not delete."));
                    }
                  }}
                >
                  <Button type="link" danger size="small">
                    Delete
                  </Button>
                </Popconfirm>
                </Space>
              ),
            },
          ]}
        />
      </Card>

      <Modal
        title="Enroll student"
        open={open}
        onCancel={() => setOpen(false)}
        footer={null}
        destroyOnHidden
        afterClose={() => form.resetFields()}
      >
        <Form
          form={form}
          layout="vertical"
          onFinish={async (values: {
            firstName: string;
            lastName: string;
            admissionNumber: string;
            gender: string;
            dateOfBirth: dayjs.Dayjs;
            enrollmentDate: dayjs.Dayjs;
            entryAcademicYearId?: string;
            entryClassLevelId?: string;
            entryStreamId?: string;
          }) => {
            try {
              await createStudent.mutateAsync({
                firstName: values.firstName,
                lastName: values.lastName,
                admissionNumber: values.admissionNumber,
                gender: values.gender,
                dateOfBirth: values.dateOfBirth.format("YYYY-MM-DD"),
                enrollmentDate: values.enrollmentDate.format("YYYY-MM-DD"),
                entryAcademicYearId: values.entryAcademicYearId,
                entryClassLevelId: values.entryClassLevelId,
                entryStreamId: values.entryStreamId,
              });
              message.success("Student added.");
              setOpen(false);
              form.resetFields();
              void qc.invalidateQueries({ queryKey: studentKeys.all });
            } catch (e) {
              message.error(getApiErrorMessage(e, "Could not create student."));
            }
          }}
        >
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
            name="admissionNumber"
            label="Admission number"
            rules={[{ required: true }]}
            extra="Type an existing admission number, or generate the next official one from school settings."
          >
            <Input
              placeholder="ADM-2026-0001"
              addonAfter={
                <Button
                  type="link"
                  size="small"
                  loading={generateAdmissionNumber.isPending}
                  onClick={async () => {
                    try {
                      const result =
                        await generateAdmissionNumber.mutateAsync();
                      form.setFieldValue(
                        "admissionNumber",
                        result.admissionNumber,
                      );
                      message.success("Admission number generated.");
                    } catch (e) {
                      message.error(
                        getApiErrorMessage(
                          e,
                          "Could not generate admission number.",
                        ),
                      );
                    }
                  }}
                >
                  Generate
                </Button>
              }
            />
          </Form.Item>
          <Form.Item name="gender" label="Gender" rules={[{ required: true }]}>
            <Select
              options={[
                { value: "Male", label: "Male" },
                { value: "Female", label: "Female" },
                { value: "Other", label: "Other" },
              ]}
            />
          </Form.Item>
          <Form.Item
            name="dateOfBirth"
            label="Date of birth"
            rules={[{ required: true }]}
          >
            <DatePicker className="w-full" />
          </Form.Item>
          <Form.Item
            name="enrollmentDate"
            label="Enrollment date"
            rules={[{ required: true }]}
            initialValue={dayjs()}
          >
            <DatePicker className="w-full" />
          </Form.Item>
          <Form.Item
            name="entryAcademicYearId"
            label="Academic year"
            rules={[{ required: true }]}
          >
            <Select
              options={yearOptions}
              loading={yearsQuery.isFetching}
              placeholder="Select academic year"
            />
          </Form.Item>
          <Form.Item
            name="entryClassLevelId"
            label="Grade / class level"
            rules={[{ required: true }]}
          >
            <Select
              options={levelOptions}
              loading={levelsQuery.isFetching}
              placeholder="Select grade"
              onChange={() => form.setFieldValue("entryStreamId", undefined)}
            />
          </Form.Item>
          <Form.Item name="entryStreamId" label="Stream">
            <Select
              allowClear
              options={streamOptions}
              loading={streamsQuery.isFetching}
              disabled={!selectedClassLevelId}
              placeholder={
                selectedClassLevelId
                  ? "Select stream if needed"
                  : "Select grade first"
              }
            />
          </Form.Item>
          <Form.Item>
            <Button
              type="primary"
              htmlType="submit"
              block
              size="large"
              loading={createStudent.isPending}
            >
              Register
            </Button>
          </Form.Item>
        </Form>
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
          return row
            ? `${row.firstName ?? ""} ${row.lastName ?? ""}`.trim()
            : undefined;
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
