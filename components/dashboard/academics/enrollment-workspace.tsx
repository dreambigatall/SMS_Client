"use client";

import { DirectoryTable } from "@/components/dashboard/styled-directory-table";
import { getApiErrorCode, getApiErrorMessage } from "@/lib/api-error";
import {
  useBulkSectionEnrollment,
  useDeleteSectionEnrollment,
} from "@/store/serverstate/server/academics/mutation";
import {
  sectionEnrollmentsQueryOptions,
  unassignedEnrollmentStudentsQueryOptions,
} from "@/store/serverstate/server/academics/queries";
import type {
  EnrollmentCandidateStudent,
  SectionEnrollment,
} from "@/store/serverstate/server/academics/types";
import { DeleteOutlined, EditOutlined } from "@ant-design/icons";
import { useQuery } from "@tanstack/react-query";
import { App, Button, Form, Input, Modal, Select, Space } from "antd";
import type { ColumnsType } from "antd/es/table";
import { useCallback, useMemo, useState } from "react";
import {
  AcademicsContextBar,
  AcademicsListCard,
  AcademicsPageHeader,
  AcademicsPageShell,
  AcademicsPagination,
  AcademicsTableWrap,
  PrimaryButton,
  useTablePage,
} from "./academics-list-ui";
import { ACADEMICS_PAGE_SIZE, optionFromName, paginateSlice } from "./academics-utils";
import { useAcademicsContextBar } from "./use-academics-context-bar";

export function EnrollmentWorkspace() {
  const { message, modal } = App.useApp();
  const ctx = useAcademicsContextBar();
  const [enrollForm] = Form.useForm();
  const [rosterSectionId, setRosterSectionId] = useState<string>();
  const [enrollModalOpen, setEnrollModalOpen] = useState(false);
  const [editingEnrollment, setEditingEnrollment] =
    useState<SectionEnrollment | null>(null);
  const [tablePage, setTablePage] = useTablePage();

  const enrollmentsQuery = useQuery({
    ...sectionEnrollmentsQueryOptions(rosterSectionId, ctx.effectiveYearId),
    enabled:
      ctx.canEnrollments && Boolean(rosterSectionId && ctx.effectiveYearId),
  });
  const enrollments = enrollmentsQuery.data ?? [];

  const sectionOptions = ctx.allSections.map(optionFromName);

  const enrollClassLevelId = Form.useWatch<string | undefined>(
    "classLevelId",
    enrollForm,
  );
  const enrollAcademicYearId = Form.useWatch<string | undefined>(
    "academicYearId",
    enrollForm,
  );
  const enrollSectionId = Form.useWatch<string | undefined>(
    "sectionId",
    enrollForm,
  );

  const enrollSectionOptions = useMemo(
    () =>
      ctx.allSections
        .filter((sectionRow) => sectionRow.classLevelId === enrollClassLevelId)
        .map(optionFromName),
    [ctx.allSections, enrollClassLevelId],
  );

  const selectedEnrollSection = useMemo(
    () => ctx.allSections.find((sectionRow) => sectionRow.id === enrollSectionId),
    [ctx.allSections, enrollSectionId],
  );

  const unassignedStudentsQuery = useQuery(
    unassignedEnrollmentStudentsQueryOptions({
      academicYearId: enrollAcademicYearId ?? ctx.effectiveYearId,
      classLevelId: enrollClassLevelId,
      streamId: selectedEnrollSection?.streamId ?? undefined,
    }),
  );

  const enrollmentCandidateOptions = useMemo(
    () =>
      (unassignedStudentsQuery.data ?? []).map(
        (student: EnrollmentCandidateStudent) => ({
          value: student.id,
          label:
            `${student.firstName ?? ""} ${student.lastName ?? ""}`.trim() ||
            student.admissionNumber ||
            student.id,
        }),
      ),
    [unassignedStudentsQuery.data],
  );

  const yearById = useMemo(
    () => new Map(ctx.years.map((year) => [year.id, year])),
    [ctx.years],
  );
  const sectionById = useMemo(
    () => new Map(ctx.allSections.map((section) => [section.id, section])),
    [ctx.allSections],
  );

  const bulkEnroll = useBulkSectionEnrollment();
  const deleteEnrollment = useDeleteSectionEnrollment();

  const { slice } = paginateSlice(enrollments, tablePage, ACADEMICS_PAGE_SIZE);

  const onError = (error: unknown) =>
    message.error(getApiErrorMessage(error, "Request failed."));

  const studentLabel = (enrollment: SectionEnrollment) => {
    if (enrollment.student) {
      const name =
        `${enrollment.student.firstName ?? ""} ${enrollment.student.lastName ?? ""}`.trim();
      if (name && enrollment.student.admissionNumber) {
        return `${name} (${enrollment.student.admissionNumber})`;
      }
      return name || enrollment.student.admissionNumber || enrollment.studentId;
    }
    return enrollment.studentId;
  };

  const closeEnrollModal = () => {
    setEnrollModalOpen(false);
    setEditingEnrollment(null);
    enrollForm.resetFields();
  };

  const openEnrollModal = useCallback((enrollment?: SectionEnrollment) => {
    setEditingEnrollment(enrollment ?? null);
    setEnrollModalOpen(true);
  }, []);

  const removeEnrollment = async (enrollment: SectionEnrollment) => {
    try {
      await deleteEnrollment.mutateAsync(enrollment.id);
      message.success("Enrollment removed.");
    } catch (error) {
      if (getApiErrorCode(error) === "DEPENDENCY_EXISTS") {
        message.error(
          getApiErrorMessage(
            error,
            "Cannot remove this enrollment — the student has attendance, gradebook, exam, or report card records in this section.",
          ),
        );
        return;
      }
      onError(error);
    }
  };

  const confirmRemoveEnrollment = (enrollment: SectionEnrollment) => {
    modal.confirm({
      title: "Remove this enrollment?",
      content: `Remove ${studentLabel(enrollment)} from this section roster? This does not delete the student record. Removal is blocked if the student already has academic history in this section.`,
      okText: "Remove",
      okButtonProps: { danger: true },
      onOk: () => removeEnrollment(enrollment),
    });
  };

  const columns: ColumnsType<SectionEnrollment> = useMemo(
    () => [
      {
        title: "Student",
        key: "student",
        render: (_, row) => (
          <span className="academics-page__cell-primary">
            {row.student
              ? `${row.student.firstName ?? ""} ${row.student.lastName ?? ""}`.trim()
              : row.studentId}
          </span>
        ),
      },
      {
        title: "Section",
        key: "section",
        render: (_, row) =>
          sectionById.get(row.sectionId)?.name ?? row.sectionId,
      },
      {
        title: "Year",
        key: "year",
        render: (_, row) => (
          <span className="academics-page__cell-tabular">
            {yearById.get(row.academicYearId)?.name ?? row.academicYearId}
          </span>
        ),
      },
      {
        title: "Action",
        key: "action",
        align: "right",
        render: (_, row) => (
          <Space size={4}>
            <Button
              type="text"
              icon={<EditOutlined />}
              aria-label={`Transfer ${studentLabel(row)}`}
              disabled={!ctx.canEnrollments}
              onClick={() => openEnrollModal(row)}
            />
            <Button
              type="text"
              danger
              icon={<DeleteOutlined />}
              aria-label={`Remove ${studentLabel(row)}`}
              disabled={!ctx.canEnrollments}
              onClick={() => confirmRemoveEnrollment(row)}
            />
          </Space>
        ),
      },
    ],
    [ctx.canEnrollments, openEnrollModal, sectionById, yearById],
  );

  return (
    <AcademicsPageShell>
      <AcademicsPageHeader />
      <AcademicsContextBar
        yearOptions={ctx.yearOptions}
        termOptions={ctx.termOptions}
        effectiveYearId={ctx.effectiveYearId}
        selectedTermId={ctx.selectedTermId}
        onYearChange={(value) => {
          ctx.setSelectedYearId(value);
          ctx.setSelectedTermId(undefined);
          setTablePage(1);
        }}
        onTermChange={ctx.setSelectedTermId}
        classLevels={ctx.levels.length}
        sections={ctx.allSections.length}
        subjects={ctx.subjects.length}
      />

      <AcademicsListCard
        title="Enrollment list"
        action={
          <PrimaryButton
            disabled={!ctx.canEnrollments}
            onClick={() => openEnrollModal()}
          >
            Enroll students
          </PrimaryButton>
        }
        toolbar={
          <div className="academics-page__toolbar">
            <div className="academics-page__toolbar-filters">
              <Select
                className="academics-page__select"
                placeholder="Choose section to view roster"
                options={sectionOptions}
                value={rosterSectionId}
                onChange={(value) => {
                  setRosterSectionId(value);
                  setTablePage(1);
                }}
              />
              <Select
                className="academics-page__select"
                placeholder="Academic year"
                options={ctx.yearOptions}
                value={ctx.effectiveYearId}
                onChange={ctx.setSelectedYearId}
              />
            </div>
          </div>
        }
        footer={
          <AcademicsPagination
            total={enrollments.length}
            page={tablePage}
            onPageChange={setTablePage}
          />
        }
      >
        <AcademicsTableWrap>
          {!rosterSectionId ? (
            <p className="academics-page__empty">
              Choose a section and academic year to view the roster.
            </p>
          ) : (
            <DirectoryTable<SectionEnrollment>
              variant="academics"
              rowKey="id"
              columns={columns}
              dataSource={slice}
              loading={enrollmentsQuery.isFetching}
              locale={{
                emptyText: "No students enrolled in this section.",
              }}
            />
          )}
        </AcademicsTableWrap>
      </AcademicsListCard>

      <Modal
        title={
          editingEnrollment
            ? "Transfer student to another section"
            : "Enroll students into section"
        }
        open={enrollModalOpen}
        footer={null}
        onCancel={closeEnrollModal}
        afterOpenChange={(open) => {
          if (!open) return;
          if (editingEnrollment) {
            const section =
              sectionById.get(editingEnrollment.sectionId) ??
              editingEnrollment.section;
            enrollForm.setFieldsValue({
              academicYearId: editingEnrollment.academicYearId,
              classLevelId: section?.classLevelId,
              sectionId: editingEnrollment.sectionId,
            });
          } else {
            const rosterSection = rosterSectionId
              ? sectionById.get(rosterSectionId)
              : undefined;
            enrollForm.setFieldsValue({
              academicYearId: ctx.effectiveYearId,
              classLevelId: rosterSection?.classLevelId,
              sectionId: rosterSectionId,
              studentIds: undefined,
            });
          }
        }}
        destroyOnHidden
      >
        <Form
          form={enrollForm}
          key={
            editingEnrollment?.id ??
            `enroll-${ctx.effectiveYearId ?? "year"}`
          }
          layout="vertical"
          initialValues={{ academicYearId: ctx.effectiveYearId }}
          onFinish={async (values) => {
            try {
              if (editingEnrollment) {
                await bulkEnroll.mutateAsync({
                  sectionId: values.sectionId as string,
                  academicYearId: values.academicYearId as string,
                  studentIds: [editingEnrollment.studentId],
                });
                setRosterSectionId(values.sectionId as string);
                message.success("Student transferred to the new section.");
              } else {
                const payload = { ...values };
                delete payload.classLevelId;
                await bulkEnroll.mutateAsync(payload);
                setRosterSectionId(payload.sectionId);
                message.success("Students enrolled.");
              }
              closeEnrollModal();
            } catch (error) {
              onError(error);
            }
          }}
        >
          {editingEnrollment ? (
            <Form.Item label="Student">
              <Input disabled value={studentLabel(editingEnrollment)} />
            </Form.Item>
          ) : null}
          <Form.Item
            name="classLevelId"
            label="Class level"
            rules={[{ required: true }]}
          >
            <Select
              options={ctx.levelOptions}
              showSearch={{ optionFilterProp: "label" }}
              placeholder="Select class level first"
              onChange={() => {
                enrollForm.setFieldValue("sectionId", undefined);
                enrollForm.setFieldValue("studentIds", undefined);
              }}
            />
          </Form.Item>
          <Form.Item
            name="sectionId"
            label="Section"
            rules={[{ required: true }]}
          >
            <Select
              options={enrollSectionOptions}
              showSearch={{ optionFilterProp: "label" }}
              disabled={!enrollClassLevelId}
              onChange={() => enrollForm.setFieldValue("studentIds", undefined)}
              placeholder={
                enrollClassLevelId
                  ? "Select section"
                  : "Select class level first"
              }
            />
          </Form.Item>
          <Form.Item
            name="academicYearId"
            label="Year"
            rules={[{ required: true }]}
          >
            <Select
              options={ctx.yearOptions}
              disabled={Boolean(editingEnrollment)}
            />
          </Form.Item>
          {!editingEnrollment ? (
            <Form.Item
              name="studentIds"
              label="Students"
              rules={[{ required: true }]}
            >
              <Select
                mode="multiple"
                options={enrollmentCandidateOptions}
                loading={unassignedStudentsQuery.isFetching}
                disabled={!enrollClassLevelId || !enrollSectionId}
                showSearch={{ optionFilterProp: "label" }}
                placeholder={
                  enrollClassLevelId && enrollSectionId
                    ? "Select unassigned students for this grade"
                    : "Select grade and section first"
                }
              />
            </Form.Item>
          ) : null}
          <Button
            type="primary"
            htmlType="submit"
            loading={bulkEnroll.isPending}
            block
          >
            {editingEnrollment ? "Save transfer" : "Enroll selected students"}
          </Button>
        </Form>
      </Modal>
    </AcademicsPageShell>
  );
}
