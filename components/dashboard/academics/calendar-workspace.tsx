"use client";

import { DirectoryTable } from "@/components/dashboard/styled-directory-table";
import { getApiErrorCode, getApiErrorMessage } from "@/lib/api-error";
import {
  useCreateAcademicTerm,
  useCreateAcademicYear,
  useDeleteAcademicTerm,
  useDeleteAcademicYear,
  useUpdateAcademicTerm,
  useUpdateAcademicYear,
} from "@/store/serverstate/server/academics/mutation";
import { academicTermsQueryOptions } from "@/store/serverstate/server/academics/queries";
import type { AcademicTerm, AcademicYear } from "@/store/serverstate/server/academics/types";
import { CalendarOutlined, DeleteOutlined, EditOutlined } from "@ant-design/icons";
import { useQuery } from "@tanstack/react-query";
import {
  App,
  Button,
  Checkbox,
  DatePicker,
  Form,
  Input,
  InputNumber,
  Modal,
  Select,
  Space,
} from "antd";
import type { ColumnsType } from "antd/es/table";
import dayjs, { type Dayjs } from "dayjs";
import { useCallback, useMemo, useState } from "react";
import {
  AcademicsContextBar,
  AcademicsListCard,
  AcademicsPageHeader,
  AcademicsPageShell,
  AcademicsPagination,
  AcademicsTableWrap,
  AcademicsTabs,
  PrimaryButton,
  StatusBadge,
  useTablePage,
} from "./academics-list-ui";
import {
  ACADEMICS_PAGE_SIZE,
  buildOccupiedTermRanges,
  isDateInOccupiedRanges,
  paginateSlice,
  toApiDate,
} from "./academics-utils";
import { useAcademicsContextBar } from "./use-academics-context-bar";

const TERM_TYPES = ["SEMESTER", "TRIMESTER", "QUARTER", "CUSTOM"];

const baseYearColumns: ColumnsType<AcademicYear> = [
  {
    title: "Year",
    dataIndex: "name",
    key: "name",
    render: (name: string) => (
      <span className="academics-page__cell-primary">{name}</span>
    ),
  },
  {
    title: "Start",
    dataIndex: "startDate",
    key: "startDate",
    render: (value: string) => (
      <span className="academics-page__cell-tabular">{value}</span>
    ),
  },
  {
    title: "End",
    dataIndex: "endDate",
    key: "endDate",
    render: (value: string) => (
      <span className="academics-page__cell-tabular">{value}</span>
    ),
  },
  {
    title: "Status",
    key: "status",
    render: (_, row) => (
      <StatusBadge
        active={Boolean(row.isCurrent)}
        activeLabel="Current"
        inactiveLabel="Archive"
      />
    ),
  },
];

const baseTermColumns: ColumnsType<AcademicTerm> = [
  {
    title: "Term",
    dataIndex: "name",
    key: "name",
    render: (name: string) => (
      <span className="academics-page__cell-primary">{name}</span>
    ),
  },
  { title: "Type", dataIndex: "type", key: "type" },
  {
    title: "Code",
    dataIndex: "code",
    key: "code",
    render: (code: string | undefined) => (
      <span className="academics-page__cell-tabular">{code ?? "—"}</span>
    ),
  },
  {
    title: "Start",
    dataIndex: "startDate",
    key: "startDate",
    render: (value: string) => (
      <span className="academics-page__cell-tabular">{value}</span>
    ),
  },
  {
    title: "End",
    dataIndex: "endDate",
    key: "endDate",
    render: (value: string) => (
      <span className="academics-page__cell-tabular">{value}</span>
    ),
  },
  {
    title: "Current",
    key: "current",
    render: (_, row) => (
      <StatusBadge
        active={Boolean(row.isCurrent)}
        activeLabel="Yes"
        inactiveLabel="No"
      />
    ),
  },
];

export function CalendarWorkspace() {
  const { message, modal } = App.useApp();
  const ctx = useAcademicsContextBar();
  const [yearForm] = Form.useForm();
  const [termForm] = Form.useForm();
  const [activeTab, setActiveTab] = useState<"years" | "terms">("years");
  const [yearModalOpen, setYearModalOpen] = useState(false);
  const [termModalOpen, setTermModalOpen] = useState(false);
  const [editingYear, setEditingYear] = useState<AcademicYear | null>(null);
  const [editingTerm, setEditingTerm] = useState<AcademicTerm | null>(null);
  const [tablePage, setTablePage] = useTablePage();

  const createYear = useCreateAcademicYear();
  const createTerm = useCreateAcademicTerm();
  const updateYear = useUpdateAcademicYear();
  const deleteYear = useDeleteAcademicYear();
  const updateTerm = useUpdateAcademicTerm();
  const deleteTerm = useDeleteAcademicTerm();

  const termYearIdForForm =
    Form.useWatch<string | undefined>("academicYearId", termForm) ??
    ctx.effectiveYearId;
  const termYearTermsQuery = useQuery({
    ...academicTermsQueryOptions(termYearIdForForm),
    enabled: ctx.canTerms && Boolean(termYearIdForForm) && termModalOpen,
  });
  const termYearTerms = useMemo(
    () => termYearTermsQuery.data ?? [],
    [termYearTermsQuery.data],
  );
  const yearStartDate = Form.useWatch<Dayjs | undefined>("startDate", yearForm);
  const yearEndDate = Form.useWatch<Dayjs | undefined>("endDate", yearForm);
  const termStartDate = Form.useWatch<Dayjs | undefined>("startDate", termForm);
  const termEndDate = Form.useWatch<Dayjs | undefined>("endDate", termForm);
  const termAcademicYearId = Form.useWatch<string | undefined>(
    "academicYearId",
    termForm,
  );

  const selectedTermYear = ctx.years.find(
    (year) => year.id === (termAcademicYearId ?? ctx.effectiveYearId),
  );
  const termYearStart = selectedTermYear?.startDate
    ? dayjs(selectedTermYear.startDate)
    : undefined;
  const termYearEnd = selectedTermYear?.endDate
    ? dayjs(selectedTermYear.endDate)
    : undefined;
  const termsForOverlap = useMemo(() => {
    if (!editingTerm) return termYearTerms;
    return termYearTerms.filter((term) => term.id !== editingTerm.id);
  }, [termYearTerms, editingTerm]);
  const occupiedTermRanges = useMemo(
    () => buildOccupiedTermRanges(termsForOverlap),
    [termsForOverlap],
  );

  const rows =
    activeTab === "years" ? ctx.years : ctx.terms;
  const { slice, safePage } = paginateSlice(rows, tablePage, ACADEMICS_PAGE_SIZE);

  const onError = (error: unknown) =>
    message.error(getApiErrorMessage(error, "Request failed."));

  const resetPage = () => setTablePage(1);

  const closeYearModal = () => {
    setYearModalOpen(false);
    setEditingYear(null);
    yearForm.resetFields();
  };

  const closeTermModal = () => {
    setTermModalOpen(false);
    setEditingTerm(null);
    termForm.resetFields();
  };

  const openYearModal = useCallback((year?: AcademicYear) => {
    setEditingYear(year ?? null);
    setYearModalOpen(true);
  }, []);

  const openTermModal = useCallback((term?: AcademicTerm) => {
    setEditingTerm(term ?? null);
    setTermModalOpen(true);
  }, []);

  const confirmRemoveYear = (year: AcademicYear) => {
    modal.confirm({
      title: `Delete "${year.name}"?`,
      content:
        "This cannot be undone. Academic years with terms, enrollments, or gradebook records cannot be deleted.",
      okText: "Delete",
      okButtonProps: { danger: true },
      onOk: () => removeYear(year),
    });
  };

  const confirmRemoveTerm = (term: AcademicTerm) => {
    modal.confirm({
      title: `Delete "${term.name}"?`,
      content:
        "This cannot be undone. Terms used by assignments, gradebook, exams, or report cards cannot be deleted.",
      okText: "Delete",
      okButtonProps: { danger: true },
      onOk: () => removeTerm(term),
    });
  };

  const removeYear = async (year: AcademicYear) => {
    try {
      await deleteYear.mutateAsync(year.id);
      if (ctx.selectedYearId === year.id) {
        ctx.setSelectedYearId(undefined);
        ctx.setSelectedTermId(undefined);
      }
      message.success("Academic year deleted.");
    } catch (error) {
      if (getApiErrorCode(error) === "DEPENDENCY_EXISTS") {
        message.error(
          getApiErrorMessage(
            error,
            "Cannot delete this year — it has terms, enrollments, gradebook records, or other linked data.",
          ),
        );
        return;
      }
      onError(error);
    }
  };

  const removeTerm = async (term: AcademicTerm) => {
    try {
      await deleteTerm.mutateAsync(term.id);
      if (ctx.selectedTermId === term.id) {
        ctx.setSelectedTermId(undefined);
      }
      message.success("Academic term deleted.");
    } catch (error) {
      if (getApiErrorCode(error) === "DEPENDENCY_EXISTS") {
        message.error(
          getApiErrorMessage(
            error,
            "Cannot delete this term — it is used by assignments, gradebook, exams, result formulas, or report cards.",
          ),
        );
        return;
      }
      onError(error);
    }
  };

  const yearTableColumns = useMemo(() => {
    if (!ctx.canYears) return baseYearColumns;
    return [
      ...baseYearColumns,
      {
        title: "",
        key: "actions",
        width: 88,
        render: (_: unknown, row: AcademicYear) => (
          <Space size={4}>
            <Button
              type="text"
              icon={<EditOutlined />}
              aria-label={`Edit ${row.name}`}
              onClick={() => openYearModal(row)}
            />
            <Button
              type="text"
              danger
              icon={<DeleteOutlined />}
              aria-label={`Delete ${row.name}`}
              onClick={() => confirmRemoveYear(row)}
            />
          </Space>
        ),
      },
    ] satisfies ColumnsType<AcademicYear>;
  }, [ctx.canYears, openYearModal]);

  const termTableColumns = useMemo(() => {
    if (!ctx.canTerms) return baseTermColumns;
    return [
      ...baseTermColumns,
      {
        title: "",
        key: "actions",
        width: 88,
        render: (_: unknown, row: AcademicTerm) => (
          <Space size={4}>
            <Button
              type="text"
              icon={<EditOutlined />}
              aria-label={`Edit ${row.name}`}
              onClick={() => openTermModal(row)}
            />
            <Button
              type="text"
              danger
              icon={<DeleteOutlined />}
              aria-label={`Delete ${row.name}`}
              onClick={() => confirmRemoveTerm(row)}
            />
          </Space>
        ),
      },
    ] satisfies ColumnsType<AcademicTerm>;
  }, [ctx.canTerms, openTermModal]);

  const yearSaving = createYear.isPending || updateYear.isPending;
  const termSaving = createTerm.isPending || updateTerm.isPending;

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
          resetPage();
        }}
        onTermChange={(value) => {
          ctx.setSelectedTermId(value);
          resetPage();
        }}
        classLevels={ctx.levels.length}
        sections={ctx.allSections.length}
        subjects={ctx.subjects.length}
      />

      <AcademicsListCard
        title="Calendar"
        action={
          activeTab === "years" ? (
            <PrimaryButton
              disabled={!ctx.canYears}
              onClick={() => openYearModal()}
            >
              Add year
            </PrimaryButton>
          ) : (
            <PrimaryButton
              disabled={!ctx.canTerms}
              onClick={() => openTermModal()}
            >
              Add term
            </PrimaryButton>
          )
        }
        tabs={
          <AcademicsTabs
            activeKey={activeTab}
            onChange={(key) => {
              setActiveTab(key as "years" | "terms");
              resetPage();
            }}
            tabs={[
              { key: "years", label: "Academic year" },
              { key: "terms", label: "Academic term" },
            ]}
          />
        }
        toolbar={
          activeTab === "terms" && ctx.selectedYear ? (
            <div className="academics-page__toolbar">
              <span className="academics-page__chip">
                <CalendarOutlined />
                {ctx.selectedYear.name}
              </span>
            </div>
          ) : undefined
        }
        footer={
          <AcademicsPagination
            total={rows.length}
            page={tablePage}
            onPageChange={setTablePage}
          />
        }
      >
        <AcademicsTableWrap>
          {activeTab === "years" ? (
            <DirectoryTable<AcademicYear>
              variant="academics"
              rowKey="id"
              columns={yearTableColumns}
              dataSource={slice as AcademicYear[]}
              locale={{ emptyText: "No records to display." }}
            />
          ) : (
            <DirectoryTable<AcademicTerm>
              variant="academics"
              rowKey="id"
              columns={termTableColumns}
              dataSource={slice as AcademicTerm[]}
              locale={{ emptyText: "No records to display." }}
            />
          )}
        </AcademicsTableWrap>
      </AcademicsListCard>

      <Modal
        title={editingYear ? "Edit academic year" : "Create academic year"}
        open={yearModalOpen}
        footer={null}
        onCancel={closeYearModal}
        afterOpenChange={(open) => {
          if (!open) return;
          if (editingYear) {
            yearForm.setFieldsValue({
              name: editingYear.name,
              startDate: dayjs(editingYear.startDate),
              endDate: dayjs(editingYear.endDate),
              isCurrent: Boolean(editingYear.isCurrent),
            });
          } else {
            yearForm.resetFields();
            yearForm.setFieldsValue({ isCurrent: true });
          }
        }}
        destroyOnHidden
      >
        <Form
          form={yearForm}
          layout="vertical"
          initialValues={{ isCurrent: true }}
          onFinish={async (values) => {
            try {
              const startDate = values.startDate as Dayjs | undefined;
              const endDate = values.endDate as Dayjs | undefined;
              if (!startDate || !endDate) {
                message.error("Start and end dates are required.");
                return;
              }
              if (endDate.isBefore(startDate, "day")) {
                message.error("End date cannot be before start date.");
                return;
              }
              if (endDate.isAfter(startDate.add(1, "year"), "day")) {
                message.error("Academic year cannot exceed one year.");
                return;
              }
              const payload = {
                name: values.name as string,
                startDate: toApiDate(startDate),
                endDate: toApiDate(endDate),
                isCurrent: values.isCurrent as boolean | undefined,
              };
              if (editingYear) {
                await updateYear.mutateAsync({ id: editingYear.id, ...payload });
                message.success("Academic year updated.");
              } else {
                const created = await createYear.mutateAsync(payload);
                ctx.setSelectedYearId(String(created.id));
                message.success("Academic year created.");
              }
              closeYearModal();
            } catch (error) {
              onError(error);
            }
          }}
        >
          <Form.Item name="name" label="Name" rules={[{ required: true }]}>
            <Input placeholder="2024-2025" />
          </Form.Item>
          <Form.Item
            name="startDate"
            label="Start date"
            rules={[{ required: true }]}
          >
            <DatePicker
              className="w-full"
              format="YYYY-MM-DD"
              disabledDate={(current) =>
                Boolean(
                  yearEndDate &&
                  (current.isAfter(yearEndDate, "day") ||
                    current.isBefore(yearEndDate.subtract(1, "year"), "day")),
                )
              }
            />
          </Form.Item>
          <Form.Item
            name="endDate"
            label="End date"
            rules={[{ required: true }]}
          >
            <DatePicker
              className="w-full"
              format="YYYY-MM-DD"
              disabledDate={(current) =>
                Boolean(
                  yearStartDate &&
                  (current.isBefore(yearStartDate, "day") ||
                    current.isAfter(yearStartDate.add(1, "year"), "day")),
                )
              }
            />
          </Form.Item>
          <Form.Item name="isCurrent" valuePropName="checked">
            <Checkbox>Make this the active academic year</Checkbox>
          </Form.Item>
          <Button type="primary" htmlType="submit" loading={yearSaving} block>
            {editingYear ? "Save changes" : "Create year"}
          </Button>
        </Form>
      </Modal>

      <Modal
        title={editingTerm ? "Edit academic term" : "Create academic term"}
        open={termModalOpen}
        footer={null}
        onCancel={closeTermModal}
        afterOpenChange={(open) => {
          if (!open) return;
          if (editingTerm) {
            termForm.setFieldsValue({
              academicYearId: editingTerm.academicYearId,
              name: editingTerm.name,
              type: editingTerm.type,
              code: editingTerm.code,
              sortOrder: editingTerm.sortOrder,
              startDate: dayjs(editingTerm.startDate),
              endDate: dayjs(editingTerm.endDate),
              isCurrent: Boolean(editingTerm.isCurrent),
            });
          } else {
            termForm.resetFields();
            termForm.setFieldsValue({
              academicYearId: ctx.effectiveYearId,
              type: "TRIMESTER",
              isCurrent: false,
            });
          }
        }}
        destroyOnHidden
      >
        <Form
          form={termForm}
          key={editingTerm?.id ?? `term-${ctx.effectiveYearId ?? "none"}`}
          layout="vertical"
          initialValues={{
            academicYearId: ctx.effectiveYearId,
            type: "TRIMESTER",
            isCurrent: false,
          }}
          onFinish={async (values) => {
            try {
              const startDate = values.startDate as Dayjs | undefined;
              const endDate = values.endDate as Dayjs | undefined;
              const selectedYearForTerm = ctx.years.find(
                (year) => year.id === values.academicYearId,
              );
              if (!startDate || !endDate || !selectedYearForTerm) {
                message.error("Year, start date, and end date are required.");
                return;
              }
              const yearStart = dayjs(selectedYearForTerm.startDate);
              const yearEnd = dayjs(selectedYearForTerm.endDate);
              if (
                startDate.isBefore(yearStart, "day") ||
                startDate.isAfter(yearEnd, "day") ||
                endDate.isBefore(yearStart, "day") ||
                endDate.isAfter(yearEnd, "day")
              ) {
                message.error("Term dates must be within the selected academic year.");
                return;
              }
              if (endDate.isBefore(startDate, "day")) {
                message.error("Term end date cannot be before start date.");
                return;
              }
              if (
                occupiedTermRanges.some(
                  (range) =>
                    !endDate.isBefore(range.start, "day") &&
                    !startDate.isAfter(range.end, "day"),
                )
              ) {
                message.error(
                  "Selected term dates overlap with an existing term.",
                );
                return;
              }
              const payload = {
                academicYearId: values.academicYearId as string,
                name: values.name as string,
                type: values.type as string,
                code: values.code as string | undefined,
                sortOrder: values.sortOrder as number,
                startDate: toApiDate(startDate),
                endDate: toApiDate(endDate),
                isCurrent: values.isCurrent as boolean | undefined,
              };
              if (editingTerm) {
                await updateTerm.mutateAsync({ id: editingTerm.id, ...payload });
                message.success("Academic term updated.");
              } else {
                const created = await createTerm.mutateAsync(payload);
                ctx.setSelectedTermId(String(created.id));
                message.success("Term created.");
              }
              closeTermModal();
            } catch (error) {
              onError(error);
            }
          }}
        >
          <Form.Item
            name="academicYearId"
            label="Year"
            rules={[{ required: true }]}
          >
            <Select options={ctx.yearOptions} />
          </Form.Item>
          <Form.Item name="name" label="Name" rules={[{ required: true }]}>
            <Input placeholder="Term 1" />
          </Form.Item>
          <Form.Item name="type" label="Type" rules={[{ required: true }]}>
            <Select
              options={TERM_TYPES.map((value) => ({ value, label: value }))}
            />
          </Form.Item>
          <Form.Item name="code" label="Code">
            <Input placeholder="T1" />
          </Form.Item>
          <Form.Item
            name="sortOrder"
            label="Order"
            rules={[{ required: true }]}
          >
            <InputNumber className="w-full" min={1} />
          </Form.Item>
          <Form.Item
            name="startDate"
            label="Start"
            rules={[{ required: true }]}
          >
            <DatePicker
              className="w-full"
              format="YYYY-MM-DD"
              disabledDate={(current) => {
                if (!termYearStart || !termYearEnd) return false;
                if (
                  current.isBefore(termYearStart, "day") ||
                  current.isAfter(termYearEnd, "day")
                ) {
                  return true;
                }
                if (isDateInOccupiedRanges(current, occupiedTermRanges)) {
                  return true;
                }
                return Boolean(
                  termEndDate && current.isAfter(termEndDate, "day"),
                );
              }}
            />
          </Form.Item>
          <Form.Item name="endDate" label="End" rules={[{ required: true }]}>
            <DatePicker
              className="w-full"
              format="YYYY-MM-DD"
              disabledDate={(current) => {
                if (!termYearStart || !termYearEnd) return false;
                if (
                  current.isBefore(termYearStart, "day") ||
                  current.isAfter(termYearEnd, "day")
                ) {
                  return true;
                }
                if (isDateInOccupiedRanges(current, occupiedTermRanges)) {
                  return true;
                }
                return Boolean(
                  termStartDate && current.isBefore(termStartDate, "day"),
                );
              }}
            />
          </Form.Item>
          <Form.Item name="isCurrent" valuePropName="checked">
            <Checkbox>Make this the active academic term</Checkbox>
          </Form.Item>
          <Button type="primary" htmlType="submit" loading={termSaving} block>
            {editingTerm ? "Save changes" : "Add term"}
          </Button>
        </Form>
      </Modal>
    </AcademicsPageShell>
  );
}
