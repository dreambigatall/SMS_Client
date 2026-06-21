"use client";

import { optionFromName } from "@/components/dashboard/academics/academics-utils";
import { getApiErrorMessage } from "@/lib/api-error";
import { PERMISSIONS } from "@/lib/constants";
import {
  academicYearsQueryOptions,
  classLevelsQueryOptions,
  sectionEnrollmentsQueryOptions,
  sectionsQueryOptions,
} from "@/store/serverstate/server/academics/queries";
import type { SectionEnrollment } from "@/store/serverstate/server/academics/types";
import {
  useLinkParentStudent,
  useUnlinkParentStudent,
} from "@/store/serverstate/server/users/mutation";
import { userDetailQueryOptions, userKeys } from "@/store/serverstate/server/users/queries";
import { getSessionUser } from "@/store/uistate/user-session";
import { DeleteOutlined, PlusOutlined } from "@ant-design/icons";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { App, Button, Form, Modal, Select, Table, Tag } from "antd";
import { useEffect, useMemo, useState } from "react";

type LinkedStudent = {
  id: string;
  firstName?: string;
  lastName?: string;
  admissionNumber?: string;
};

type ParentProfileDetail = {
  id?: string;
  students?: LinkedStudent[];
};

type UserDetail = {
  id: string;
  firstName?: string;
  lastName?: string;
  profileType?: string | null;
  parentProfile?: ParentProfileDetail | null;
};

type LinkFormValues = {
  academicYearId?: string;
  classLevelId?: string;
  sectionId?: string;
  studentId?: string;
};

function studentLabel(student: LinkedStudent) {
  const name =
    `${student.firstName ?? ""} ${student.lastName ?? ""}`.trim() ||
    student.admissionNumber ||
    student.id;
  return student.admissionNumber ? `${name} (${student.admissionNumber})` : name;
}

function enrollmentStudentLabel(enrollment: SectionEnrollment) {
  if (!enrollment.student) return enrollment.studentId;
  return studentLabel(enrollment.student);
}

export function ParentChildrenModal({
  userId,
  open,
  onClose,
}: {
  userId?: string;
  open: boolean;
  onClose: () => void;
}) {
  const { message } = App.useApp();
  const qc = useQueryClient();
  const [form] = Form.useForm<LinkFormValues>();
  const [canManage, setCanManage] = useState(false);
  const linkStudent = useLinkParentStudent();
  const unlinkStudent = useUnlinkParentStudent();

  const classLevelId = Form.useWatch("classLevelId", form);
  const sectionId = Form.useWatch("sectionId", form);
  const academicYearId = Form.useWatch("academicYearId", form);

  useEffect(() => {
    setCanManage(
      Boolean(getSessionUser()?.permissions?.includes(PERMISSIONS.APPROVE_USERS)),
    );
  }, []);

  const userQuery = useQuery({
    ...userDetailQueryOptions(userId ?? ""),
    enabled: open && Boolean(userId),
  });

  const yearsQuery = useQuery({
    ...academicYearsQueryOptions(),
    enabled: open && canManage,
  });
  const levelsQuery = useQuery({
    ...classLevelsQueryOptions(),
    enabled: open && canManage,
  });
  const sectionsQuery = useQuery({
    ...sectionsQueryOptions(),
    enabled: open && canManage,
  });

  const years = yearsQuery.data ?? [];
  const defaultYearId =
    years.find((year) => year.isCurrent)?.id ?? years[0]?.id;
  const effectiveYearId = academicYearId ?? defaultYearId;

  useEffect(() => {
    if (!open || !defaultYearId) return;
    const currentYear = form.getFieldValue("academicYearId");
    if (!currentYear) {
      form.setFieldValue("academicYearId", defaultYearId);
    }
  }, [defaultYearId, form, open]);

  const yearOptions = useMemo(
    () =>
      years.map((year) => ({
        value: year.id,
        label: year.isCurrent ? `${year.name} (Current)` : year.name,
      })),
    [years],
  );

  const levelOptions = useMemo(
    () => (levelsQuery.data ?? []).map(optionFromName),
    [levelsQuery.data],
  );

  const sectionOptions = useMemo(
    () =>
      (sectionsQuery.data ?? [])
        .filter((section) => section.classLevelId === classLevelId)
        .map((section) => ({
          value: section.id,
          label: section.stream?.name
            ? `${section.name} · ${section.stream.name}`
            : section.name,
        })),
    [classLevelId, sectionsQuery.data],
  );

  const enrollmentsQuery = useQuery({
    ...sectionEnrollmentsQueryOptions(sectionId, effectiveYearId),
    enabled: open && Boolean(sectionId && effectiveYearId),
  });

  const user = userQuery.data as UserDetail | undefined;
  const linkedStudents = user?.parentProfile?.students ?? [];

  const studentOptions = useMemo(() => {
    const linkedIds = new Set(linkedStudents.map((student) => student.id));
    return (enrollmentsQuery.data ?? [])
      .filter(
        (enrollment) =>
          enrollment.studentId && !linkedIds.has(enrollment.studentId),
      )
      .map((enrollment) => ({
        value: enrollment.studentId,
        label: enrollmentStudentLabel(enrollment),
      }));
  }, [enrollmentsQuery.data, linkedStudents]);

  const resetStudentPicker = () => {
    form.setFieldsValue({
      classLevelId: undefined,
      sectionId: undefined,
      studentId: undefined,
    });
  };

  const handleLink = async (values: LinkFormValues) => {
    if (!userId || !values.studentId) return;
    try {
      await linkStudent.mutateAsync({
        userId,
        studentId: values.studentId,
      });
      message.success("Child linked to parent.");
      form.setFieldsValue({
        classLevelId: undefined,
        sectionId: undefined,
        studentId: undefined,
      });
      void qc.invalidateQueries({ queryKey: userKeys.detail(userId) });
    } catch (error) {
      message.error(getApiErrorMessage(error, "Could not link child."));
    }
  };

  const handleUnlink = async (studentId: string) => {
    if (!userId) return;
    try {
      await unlinkStudent.mutateAsync({ userId, studentId });
      message.success("Child unlinked.");
      void qc.invalidateQueries({ queryKey: userKeys.detail(userId) });
    } catch (error) {
      message.error(getApiErrorMessage(error, "Could not unlink child."));
    }
  };

  return (
    <Modal
      title="Linked children"
      open={open}
      onCancel={onClose}
      footer={null}
      width={760}
      destroyOnClose
      afterClose={resetStudentPicker}
    >
      {user?.profileType !== "PARENT" ? (
        <p>This user is not a parent account.</p>
      ) : (
        <>
          <p className="mb-4 text-neutral-600">
            Attach additional children without creating a new parent invite. Pick
            grade, section, then student. Already linked children are hidden from
            the list.
          </p>

          <Table
            rowKey="id"
            loading={userQuery.isPending}
            dataSource={linkedStudents}
            pagination={false}
            columns={[
              {
                title: "Student",
                render: (_, student) => studentLabel(student),
              },
              {
                title: "Admission #",
                dataIndex: "admissionNumber",
                render: (value?: string) => value ?? "—",
              },
              {
                title: "Action",
                align: "right",
                render: (_, student) => (
                  <Button
                    danger
                    size="small"
                    icon={<DeleteOutlined />}
                    disabled={
                      linkedStudents.length <= 1 || unlinkStudent.isPending
                    }
                    onClick={() => void handleUnlink(student.id)}
                  >
                    Remove
                  </Button>
                ),
              },
            ]}
          />

          {linkedStudents.length <= 1 ? (
            <Tag color="blue" className="mt-3">
              At least one child must stay linked.
            </Tag>
          ) : null}

          <Form
            form={form}
            layout="vertical"
            className="mt-5"
            onFinish={(values) => void handleLink(values)}
          >
            <div className="grid gap-0 md:grid-cols-2 md:gap-x-4">
              <Form.Item
                name="academicYearId"
                label="Academic year"
                rules={[{ required: true, message: "Select academic year" }]}
              >
                <Select
                  loading={yearsQuery.isPending}
                  options={yearOptions}
                  placeholder="Select year"
                  onChange={() => {
                    form.setFieldsValue({
                      sectionId: undefined,
                      studentId: undefined,
                    });
                  }}
                />
              </Form.Item>

              <Form.Item
                name="classLevelId"
                label="Grade / class level"
                rules={[{ required: true, message: "Select grade" }]}
              >
                <Select
                  loading={levelsQuery.isPending}
                  options={levelOptions}
                  showSearch={{ optionFilterProp: "label" }}
                  placeholder="Select grade first"
                  onChange={() => {
                    form.setFieldsValue({
                      sectionId: undefined,
                      studentId: undefined,
                    });
                  }}
                />
              </Form.Item>

              <Form.Item
                name="sectionId"
                label="Section"
                rules={[{ required: true, message: "Select section" }]}
              >
                <Select
                  loading={sectionsQuery.isPending}
                  options={sectionOptions}
                  showSearch={{ optionFilterProp: "label" }}
                  disabled={!classLevelId}
                  placeholder={
                    classLevelId ? "Select section" : "Select grade first"
                  }
                  onChange={() => form.setFieldValue("studentId", undefined)}
                />
              </Form.Item>

              <Form.Item
                name="studentId"
                label="Student"
                rules={[{ required: true, message: "Select a student" }]}
              >
                <Select
                  loading={enrollmentsQuery.isFetching}
                  options={studentOptions}
                  showSearch={{ optionFilterProp: "label" }}
                  disabled={!sectionId}
                  placeholder={
                    !sectionId
                      ? "Select section first"
                      : studentOptions.length
                        ? "Select student"
                        : "No available students in this section"
                  }
                  notFoundContent={
                    sectionId
                      ? "No students to link in this section (or all are already linked)."
                      : undefined
                  }
                />
              </Form.Item>
            </div>

            <Form.Item className="!mb-0">
              <Button
                type="primary"
                htmlType="submit"
                icon={<PlusOutlined />}
                loading={linkStudent.isPending}
                disabled={!studentOptions.length && Boolean(sectionId)}
              >
                Link child
              </Button>
            </Form.Item>
          </Form>
        </>
      )}
    </Modal>
  );
}
