"use client";

import { DirectoryTable } from "@/components/dashboard/styled-directory-table";
import { getApiErrorCode, getApiErrorMessage } from "@/lib/api-error";
import {
  useCreateSubject,
  useDeleteSubject,
  useUpdateSubject,
} from "@/store/serverstate/server/academics/mutation";
import { subjectsQueryOptions } from "@/store/serverstate/server/academics/queries";
import type { Subject } from "@/store/serverstate/server/academics/types";
import { DeleteOutlined, EditOutlined } from "@ant-design/icons";
import { useQuery } from "@tanstack/react-query";
import {
  App,
  Button,
  Form,
  Input,
  Modal,
  Space,
} from "antd";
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
import { ACADEMICS_PAGE_SIZE, paginateSlice } from "./academics-utils";
import { useAcademicsContextBar } from "./use-academics-context-bar";

const baseSubjectColumns: ColumnsType<Subject> = [
  {
    title: "Subject",
    dataIndex: "name",
    key: "name",
    render: (name: string) => (
      <span className="academics-page__cell-primary">{name}</span>
    ),
  },
  {
    title: "Code",
    dataIndex: "code",
    key: "code",
    render: (code: string) => (
      <span className="academics-page__cell-tabular">{code}</span>
    ),
  },
];

export function SubjectsWorkspace() {
  const { message, modal } = App.useApp();
  const ctx = useAcademicsContextBar();
  const [subjectForm] = Form.useForm();
  const [subjectModalOpen, setSubjectModalOpen] = useState(false);
  const [editingSubject, setEditingSubject] = useState<Subject | null>(null);
  const [tablePage, setTablePage] = useTablePage();

  const subjectsQuery = useQuery({
    ...subjectsQueryOptions(),
    enabled: ctx.canReadAcademics || ctx.canSubjects,
  });
  const subjects = useMemo(
    () => subjectsQuery.data ?? [],
    [subjectsQuery.data],
  );

  const createSubject = useCreateSubject();
  const updateSubject = useUpdateSubject();
  const deleteSubject = useDeleteSubject();
  const { slice } = paginateSlice(subjects, tablePage, ACADEMICS_PAGE_SIZE);

  const onError = (error: unknown) =>
    message.error(getApiErrorMessage(error, "Request failed."));

  const closeSubjectModal = () => {
    setSubjectModalOpen(false);
    setEditingSubject(null);
    subjectForm.resetFields();
  };

  const openSubjectModal = useCallback((subject?: Subject) => {
    setEditingSubject(subject ?? null);
    setSubjectModalOpen(true);
  }, []);

  const confirmRemoveSubject = (subject: Subject) => {
    modal.confirm({
      title: `Delete "${subject.name}"?`,
      content:
        "This cannot be undone. Subjects used by teacher assignments, gradebook, exams, or result formulas cannot be deleted.",
      okText: "Delete",
      okButtonProps: { danger: true },
      onOk: () => removeSubject(subject),
    });
  };

  const removeSubject = async (subject: Subject) => {
    try {
      await deleteSubject.mutateAsync(subject.id);
      message.success("Subject deleted.");
    } catch (error) {
      if (getApiErrorCode(error) === "DEPENDENCY_EXISTS") {
        message.error(
          getApiErrorMessage(
            error,
            "Cannot delete this subject — it is used by teacher assignments, gradebook, exams, or result formulas.",
          ),
        );
        return;
      }
      onError(error);
    }
  };

  const subjectTableColumns = useMemo(() => {
    if (!ctx.canSubjects) return baseSubjectColumns;
    return [
      ...baseSubjectColumns,
      {
        title: "",
        key: "actions",
        width: 88,
        render: (_: unknown, row: Subject) => (
          <Space size={4}>
            <Button
              type="text"
              icon={<EditOutlined />}
              aria-label={`Edit ${row.name}`}
              onClick={() => openSubjectModal(row)}
            />
            <Button
              type="text"
              danger
              icon={<DeleteOutlined />}
              aria-label={`Delete ${row.name}`}
              onClick={() => confirmRemoveSubject(row)}
            />
          </Space>
        ),
      },
    ] satisfies ColumnsType<Subject>;
  }, [confirmRemoveSubject, ctx.canSubjects, openSubjectModal]);

  const subjectSaving = createSubject.isPending || updateSubject.isPending;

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
        onTermChange={(value) => {
          ctx.setSelectedTermId(value);
          setTablePage(1);
        }}
        classLevels={ctx.levels.length}
        sections={ctx.allSections.length}
        subjects={subjects.length}
      />

      <AcademicsListCard
        title="Subjects"
        action={
          <PrimaryButton
            disabled={!ctx.canSubjects}
            onClick={() => openSubjectModal()}
          >
            Add subject
          </PrimaryButton>
        }
        footer={
          <AcademicsPagination
            total={subjects.length}
            page={tablePage}
            onPageChange={setTablePage}
          />
        }
      >
        <AcademicsTableWrap>
          <DirectoryTable<Subject>
            variant="academics"
            rowKey="id"
            columns={subjectTableColumns}
            dataSource={slice}
            loading={subjectsQuery.isFetching && subjects.length === 0}
            locale={{
              emptyText:
                "No subjects yet. Add your first subject to get started.",
            }}
          />
        </AcademicsTableWrap>
      </AcademicsListCard>

      <Modal
        title={editingSubject ? "Edit subject" : "Create subject"}
        open={subjectModalOpen}
        footer={null}
        onCancel={closeSubjectModal}
        afterOpenChange={(open) => {
          if (!open) return;
          if (editingSubject) {
            subjectForm.setFieldsValue({
              name: editingSubject.name,
              code: editingSubject.code,
            });
          } else {
            subjectForm.resetFields();
          }
        }}
        destroyOnHidden
      >
        <Form
          form={subjectForm}
          layout="vertical"
          onFinish={async (values) => {
            try {
              const payload = {
                name: values.name as string,
                code: values.code as string,
              };
              if (editingSubject) {
                await updateSubject.mutateAsync({
                  id: editingSubject.id,
                  ...payload,
                });
                message.success("Subject updated.");
              } else {
                await createSubject.mutateAsync(payload);
                message.success("Subject created.");
              }
              closeSubjectModal();
            } catch (error) {
              onError(error);
            }
          }}
        >
          <Form.Item name="name" label="Name" rules={[{ required: true }]}>
            <Input placeholder="Mathematics" />
          </Form.Item>
          <Form.Item name="code" label="Code" rules={[{ required: true }]}>
            <Input placeholder="MATH-101" />
          </Form.Item>
          <Button
            type="primary"
            htmlType="submit"
            loading={subjectSaving}
            block
          >
            {editingSubject ? "Save changes" : "Add subject"}
          </Button>
        </Form>
      </Modal>
    </AcademicsPageShell>
  );
}
