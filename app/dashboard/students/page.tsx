"use client";

import { DashboardPageHeader } from "@/components/dashboard/page-header";
import { PERMISSIONS } from "@/lib/constants";
import { getApiErrorMessage } from "@/lib/api-error";
import {
  useCreateStudent,
  useDeleteStudent,
} from "@/store/serverstate/server/students/mutation";
import {
  studentKeys,
  studentsListQueryOptions,
} from "@/store/serverstate/server/students/queries";
import { getSessionUser } from "@/store/uistate/user-session";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { IdcardOutlined, PlusOutlined } from "@ant-design/icons";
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
};

export default function DashboardStudentsPage() {
  const { message } = App.useApp();
  const qc = useQueryClient();
  const [open, setOpen] = useState(false);
  const [form] = Form.useForm();
  const [canCreate, setCanCreate] = useState(false);

  useEffect(() => {
    const u = getSessionUser();
    startTransition(() => {
      setCanCreate(Boolean(u?.permissions?.includes(PERMISSIONS.CREATE_STUDENT)));
    });
  }, []);

  const studentsQuery = useQuery(studentsListQueryOptions());
  const createStudent = useCreateStudent();
  const deleteStudent = useDeleteStudent();

  const rows = useMemo(
    () =>
      (Array.isArray(studentsQuery.data) ? studentsQuery.data : []) as StudentRow[],
    [studentsQuery.data],
  );

  return (
    <div>
      <DashboardPageHeader
        icon={<IdcardOutlined />}
        title="Students"
        description="Directory for your school — admission numbers, enrollment, and guardian-ready records."
        extra={
          canCreate ? (
            <Button
              type="primary"
              size="large"
              icon={<PlusOutlined />}
              onClick={() => setOpen(true)}
            >
              Enroll student
            </Button>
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
          pagination={{ pageSize: 12 }}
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
              title: "Birth date",
              dataIndex: "dateOfBirth",
              ellipsis: true,
              render: (d: string | undefined) =>
                d ?? <Typography.Text type="secondary">—</Typography.Text>,
            },
            {
              title: "",
              key: "actions",
              width: 120,
              fixed: "right" as const,
              render: (_, row) => (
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
          }) => {
            try {
              await createStudent.mutateAsync({
                firstName: values.firstName,
                lastName: values.lastName,
                admissionNumber: values.admissionNumber,
                gender: values.gender,
                dateOfBirth: values.dateOfBirth.format("YYYY-MM-DD"),
                enrollmentDate: values.enrollmentDate.format("YYYY-MM-DD"),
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
          >
            <Input placeholder="STU-2026-001" />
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
    </div>
  );
}
