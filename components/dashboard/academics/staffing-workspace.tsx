"use client";

import "./staffing-workspace.css";
import { DirectoryTable } from "@/components/dashboard/styled-directory-table";
import { getApiErrorMessage } from "@/lib/api-error";
import { PERMISSIONS } from "@/lib/constants";
import {
  useCreateHomeroomAssignment,
  useCreateTeacherAssignment,
  useDeleteHomeroomAssignment,
  useDeleteTeacherAssignment,
  useUpdateHomeroomAssignment,
  useUpdateTeacherAssignment,
} from "@/store/serverstate/server/academics/mutation";
import {
  academicTermsQueryOptions,
  academicYearsQueryOptions,
  classLevelsQueryOptions,
  homeroomAssignmentsQueryOptions,
  sectionsQueryOptions,
  subjectsQueryOptions,
  teacherAssignmentsQueryOptions,
} from "@/store/serverstate/server/academics/queries";
import type {
  HomeroomAssignment,
  TeacherAssignment,
} from "@/store/serverstate/server/academics/types";
import { getListData } from "@/store/serverstate/server/lib/types";
import { usersListQueryOptions } from "@/store/serverstate/server/users/queries";
import { getSessionUser } from "@/store/uistate/user-session";
import {
  DeleteOutlined,
  EditOutlined,
  FilterOutlined,
  IdcardOutlined,
  LeftOutlined,
  PlusOutlined,
  RightOutlined,
} from "@ant-design/icons";
import { useQuery } from "@tanstack/react-query";
import { App, Button, Form, Modal, Select } from "antd";
import type { ColumnsType } from "antd/es/table";
import Link from "next/link";
import { useCallback, useEffect, useMemo, useState } from "react";
import {
  homeroomAssignmentFormValues,
  teacherAssignmentFormValues,
} from "./assignment-form-utils";

const EMPTY_ROWS: never[] = [];

function useHasPermission(permission: string) {
  const user = getSessionUser();
  return Boolean(user?.permissions?.includes(permission));
}

function asRecord(value: unknown): Record<string, unknown> | null {
  return value && typeof value === "object"
    ? (value as Record<string, unknown>)
    : null;
}

function normalizeUserRow(
  row: Record<string, unknown>,
): Record<string, unknown> {
  const nested = asRecord(row.user);
  if (!nested) return row;
  return { ...row, ...nested };
}

function getProfileType(row: Record<string, unknown>) {
  return String(
    row.profileType ??
      row.profile_type ??
      row.role ??
      row.userType ??
      row.user_type ??
      "",
  ).toUpperCase();
}

function getUserId(row: Record<string, unknown>) {
  return String(row.id ?? row.userId ?? row.user_id ?? "").trim();
}

function fullName(row: Record<string, unknown>) {
  return (
    `${String(row.firstName ?? "")} ${String(row.lastName ?? "")}`.trim() ||
    String(row.email ?? row.id ?? "")
  );
}

function initials(name: string) {
  return name
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((part) => part[0]?.toUpperCase() ?? "")
    .join("");
}

function getStaffProfile(row: Record<string, unknown>) {
  return asRecord(row.staffProfile ?? row.staff_profile);
}

function optionFromName(row: { id: string; name: string }) {
  return { value: row.id, label: row.name };
}

function formatAssignmentRole(role?: string) {
  switch (role?.toUpperCase()) {
    case "PRIMARY":
      return "Teacher";
    case "ASSISTANT":
      return "Assistant";
    case "SUBSTITUTE":
      return "Substitute";
    default:
      return role ?? "Teacher";
  }
}

function StatusBadge({ active }: { active: boolean }) {
  return (
    <span
      className={`staffing-page__badge ${active ? "staffing-page__badge--active" : "staffing-page__badge--leave"}`}
    >
      {active ? "Active" : "On leave"}
    </span>
  );
}

function NameCell({ name, muted }: { name: string; muted?: boolean }) {
  return (
    <div className="staffing-page__name-cell">
      <div
        className={`staffing-page__avatar ${muted ? "staffing-page__avatar--muted" : "staffing-page__avatar--primary"}`}
      >
        {initials(name)}
      </div>
      <span className="staffing-page__name">{name}</span>
    </div>
  );
}

export function StaffingWorkspace() {
  const { message, modal } = App.useApp();
  const [teacherAssignForm] = Form.useForm();
  const [homeroomAssignForm] = Form.useForm();
  const [selectedYearId, setSelectedYearId] = useState<string>();
  const [departmentFilter, setDepartmentFilter] = useState<string>("all");
  const [activeTab, setActiveTab] = useState<"teachers" | "admin">("teachers");
  const [teacherModalOpen, setTeacherModalOpen] = useState(false);
  const [homeroomModalOpen, setHomeroomModalOpen] = useState(false);
  const [editingTeacherAssignment, setEditingTeacherAssignment] =
    useState<TeacherAssignment | null>(null);
  const [editingHomeroomAssignment, setEditingHomeroomAssignment] =
    useState<HomeroomAssignment | null>(null);
  const [tablePage, setTablePage] = useState(1);
  const pageSize = 10;

  const canAssignments = useHasPermission(PERMISSIONS.MANAGE_TEACHER_ASSIGNMENTS);
  const canReadAcademics = useHasPermission(PERMISSIONS.VIEW_ACADEMICS);

  const yearsQuery = useQuery({
    ...academicYearsQueryOptions(),
    enabled: canReadAcademics || canAssignments,
  });
  const years = useMemo(() => yearsQuery.data ?? EMPTY_ROWS, [yearsQuery.data]);
  const defaultYearId =
    years.find((year) => year.isCurrent)?.id ?? years[0]?.id;
  const effectiveYearId = selectedYearId ?? defaultYearId;

  const teacherFormYearId = Form.useWatch("academicYearId", teacherAssignForm);
  const homeroomFormYearId = Form.useWatch("academicYearId", homeroomAssignForm);
  const modalYearId = teacherModalOpen
    ? teacherFormYearId
    : homeroomModalOpen
      ? homeroomFormYearId
      : undefined;
  const termsYearId = modalYearId ?? effectiveYearId;

  const termsQuery = useQuery({
    ...academicTermsQueryOptions(termsYearId),
    enabled:
      (canReadAcademics || canAssignments) &&
      Boolean(termsYearId) &&
      (teacherModalOpen || homeroomModalOpen || canReadAcademics),
  });
  const levelsQuery = useQuery({
    ...classLevelsQueryOptions(),
    enabled: canReadAcademics || canAssignments,
  });
  const allSectionsQuery = useQuery({
    ...sectionsQueryOptions(),
    enabled: canReadAcademics || canAssignments,
  });
  const subjectsQuery = useQuery({
    ...subjectsQueryOptions(),
    enabled: canReadAcademics || canAssignments,
  });
  const teacherAssignmentsQuery = useQuery({
    ...teacherAssignmentsQueryOptions(),
    enabled: canAssignments,
  });
  const homeroomAssignmentsQuery = useQuery({
    ...homeroomAssignmentsQueryOptions(),
    enabled: canAssignments,
  });
  const shouldFetchStaffUsers =
    canAssignments || teacherModalOpen || homeroomModalOpen;
  const usersQuery = useQuery({
    ...usersListQueryOptions({ page: 1, limit: 100 }),
    enabled: shouldFetchStaffUsers,
  });

  useEffect(() => {
    if (teacherModalOpen || homeroomModalOpen) {
      void usersQuery.refetch();
    }
  }, [teacherModalOpen, homeroomModalOpen, usersQuery.refetch]);

  const createTeacherAssignment = useCreateTeacherAssignment();
  const updateTeacherAssignment = useUpdateTeacherAssignment();
  const deleteTeacherAssignment = useDeleteTeacherAssignment();
  const createHomeroomAssignment = useCreateHomeroomAssignment();
  const updateHomeroomAssignment = useUpdateHomeroomAssignment();
  const deleteHomeroomAssignment = useDeleteHomeroomAssignment();

  const terms = useMemo(() => termsQuery.data ?? EMPTY_ROWS, [termsQuery.data]);
  const levels = useMemo(
    () => levelsQuery.data ?? EMPTY_ROWS,
    [levelsQuery.data],
  );
  const allSections = useMemo(
    () => allSectionsQuery.data ?? EMPTY_ROWS,
    [allSectionsQuery.data],
  );
  const subjects = useMemo(
    () => subjectsQuery.data ?? EMPTY_ROWS,
    [subjectsQuery.data],
  );

  const staffUsers = useMemo(() => {
    return getListData(usersQuery.data)
      .map((row) => normalizeUserRow(row as Record<string, unknown>))
      .filter((user) => {
        const profileType = getProfileType(user);
        const hasStaffProfile = Boolean(getStaffProfile(user));
        if (hasStaffProfile) return true;
        return profileType !== "PARENT" && profileType !== "STUDENT";
      });
  }, [usersQuery.data]);

  const departments = useMemo(() => {
    const set = new Set<string>();
    for (const user of staffUsers) {
      const dept = String(getStaffProfile(user)?.department ?? "").trim();
      if (dept) set.add(dept);
    }
    for (const subject of subjects) {
      if (subject.name) set.add(subject.name);
    }
    return [...set].sort();
  }, [staffUsers, subjects]);

  const yearOptions = years.map((year) => ({
    value: year.id,
    label: year.isCurrent ? `${year.name} (Current)` : year.name,
  }));
  const termOptions = terms.map(optionFromName);
  const levelOptions = levels.map(optionFromName);
  const subjectOptions = subjects.map(optionFromName);
  const staffOptions = useMemo(
    () =>
      staffUsers
        .filter((user) => {
          if (!getUserId(user)) return false;
          const profileType = getProfileType(user);
          const hasStaffProfile = Boolean(getStaffProfile(user));
          if (hasStaffProfile) return true;
          return profileType !== "PARENT" && profileType !== "STUDENT";
        })
        .map((user) => ({
          value: getUserId(user),
          label: fullName(user),
        })),
    [staffUsers],
  );

  const teacherClassLevelId = Form.useWatch<string | undefined>(
    "classLevelId",
    teacherAssignForm,
  );
  const homeroomClassLevelId = Form.useWatch<string | undefined>(
    "classLevelId",
    homeroomAssignForm,
  );

  const teacherSectionOptions = useMemo(
    () =>
      allSections
        .filter((sectionRow) => sectionRow.classLevelId === teacherClassLevelId)
        .map(optionFromName),
    [allSections, teacherClassLevelId],
  );
  const homeroomSectionOptions = useMemo(
    () =>
      allSections
        .filter(
          (sectionRow) => sectionRow.classLevelId === homeroomClassLevelId,
        )
        .map(optionFromName),
    [allSections, homeroomClassLevelId],
  );

  const lookups = useMemo(() => {
    const teacherMap = new Map(
      staffUsers
        .map((row) => {
          const id = getUserId(row);
          return id ? ([id, row] as const) : null;
        })
        .filter((row): row is readonly [string, Record<string, unknown>] =>
          Boolean(row),
        ),
    );
    return {
      sections: new Map(allSections.map((row) => [row.id, row])),
      subjects: new Map(subjects.map((row) => [row.id, row])),
      teachers: teacherMap,
    };
  }, [allSections, subjects, staffUsers]);

  const subjectAssignments = useMemo(() => {
    const rows = teacherAssignmentsQuery.data ?? [];
    if (departmentFilter === "all") return rows;
    return rows.filter((row) => {
      const subjectName =
        row.subject?.name ?? lookups.subjects.get(row.subjectId)?.name ?? "";
      return subjectName === departmentFilter;
    });
  }, [teacherAssignmentsQuery.data, departmentFilter, lookups.subjects]);

  const homeroomRows = useMemo(() => {
    const rows = homeroomAssignmentsQuery.data ?? [];
    if (departmentFilter === "all") return rows;
    return rows.filter((row) => {
      const sectionName =
        row.section?.name ?? lookups.sections.get(row.sectionId)?.name ?? "";
      return sectionName === departmentFilter;
    });
  }, [homeroomAssignmentsQuery.data, departmentFilter, lookups.sections]);

  const activeRows =
    activeTab === "teachers" ? subjectAssignments : homeroomRows;
  const activeTotal = activeRows.length;
  const paginatedRows = activeRows.slice(
    (tablePage - 1) * pageSize,
    tablePage * pageSize,
  );

  const totalStaff = staffUsers.length;
  const teacherCount = teacherAssignmentsQuery.data?.length ?? 0;
  const adminCount = homeroomAssignmentsQuery.data?.length ?? 0;

  const isLoading =
    activeTab === "teachers"
      ? teacherAssignmentsQuery.isFetching
      : homeroomAssignmentsQuery.isFetching;

  const onError = (error: unknown) =>
    message.error(getApiErrorMessage(error, "Request failed."));

  const closeTeacherModal = () => {
    setTeacherModalOpen(false);
    setEditingTeacherAssignment(null);
    teacherAssignForm.resetFields();
  };

  const closeHomeroomModal = () => {
    setHomeroomModalOpen(false);
    setEditingHomeroomAssignment(null);
    homeroomAssignForm.resetFields();
  };

  const resolveClassLevelId = useCallback(
    (sectionId: string) => {
      const section =
        lookups.sections.get(sectionId) ??
        allSections.find((row) => row.id === sectionId);
      return section?.classLevelId;
    },
    [allSections, lookups.sections],
  );

  const openTeacherModal = useCallback((assignment?: TeacherAssignment) => {
    setEditingTeacherAssignment(assignment ?? null);
    setTeacherModalOpen(true);
  }, []);

  const openHomeroomModal = useCallback((assignment?: HomeroomAssignment) => {
    setEditingHomeroomAssignment(assignment ?? null);
    setHomeroomModalOpen(true);
  }, []);

  const confirmRemoveTeacherAssignment = (assignment: TeacherAssignment) => {
    modal.confirm({
      title: "Remove this subject teacher assignment?",
      content:
        "This only removes the assignment record. It does not delete the teacher, class level, section, or subject.",
      okText: "Remove",
      okButtonProps: { danger: true },
      onOk: async () => {
        try {
          await deleteTeacherAssignment.mutateAsync(assignment.id);
          message.success("Assignment removed.");
        } catch (error) {
          onError(error);
        }
      },
    });
  };

  const confirmRemoveHomeroomAssignment = (assignment: HomeroomAssignment) => {
    modal.confirm({
      title: "Remove this homeroom assignment?",
      content:
        "This only removes the assignment record. It does not delete the teacher, class level, or section.",
      okText: "Remove",
      okButtonProps: { danger: true },
      onOk: async () => {
        try {
          await deleteHomeroomAssignment.mutateAsync(assignment.id);
          message.success("Homeroom assignment removed.");
        } catch (error) {
          onError(error);
        }
      },
    });
  };

  const showingFrom = activeTotal === 0 ? 0 : (tablePage - 1) * pageSize + 1;
  const showingTo = Math.min(tablePage * pageSize, activeTotal);

  const teacherColumns: ColumnsType<TeacherAssignment> = useMemo(
    () => [
      {
        title: "Teacher name",
        key: "name",
        render: (_, row) => {
          const teacherRecord = row.teacher?.id
            ? (row.teacher as unknown as Record<string, unknown>)
            : lookups.teachers.get(row.teacherId);
          const name = teacherRecord
            ? fullName(teacherRecord)
            : (lookups.teachers.get(row.teacherId)
                ? fullName(lookups.teachers.get(row.teacherId)!)
                : row.teacherId);
          return <NameCell name={name} />;
        },
      },
      {
        title: "Role",
        key: "role",
        render: (_, row) => formatAssignmentRole(row.role),
      },
      {
        title: "Department",
        key: "department",
        render: (_, row) =>
          row.subject?.name ??
          lookups.subjects.get(row.subjectId)?.name ??
          "—",
      },
      {
        title: "Contact",
        key: "contact",
        render: (_, row) => {
          const teacherRecord = row.teacher?.id
            ? (row.teacher as unknown as Record<string, unknown>)
            : lookups.teachers.get(row.teacherId);
          const sectionName =
            row.section?.name ??
            lookups.sections.get(row.sectionId)?.name ??
            "—";
          const email = teacherRecord
            ? String(teacherRecord.email ?? sectionName)
            : sectionName;
          return <span className="staffing-page__contact">{email}</span>;
        },
      },
      {
        title: "Status",
        key: "status",
        render: () => <StatusBadge active />,
      },
      {
        title: "Action",
        key: "action",
        render: (_, row) => (
          <div className="staffing-page__row-actions">
            <button
              type="button"
              className="staffing-page__edit"
              title="Edit"
              disabled={!canAssignments}
              onClick={() => openTeacherModal(row)}
            >
              <EditOutlined />
            </button>
            <button
              type="button"
              className="staffing-page__delete"
              title="Remove"
              disabled={!canAssignments}
              onClick={() => confirmRemoveTeacherAssignment(row)}
            >
              <DeleteOutlined />
            </button>
          </div>
        ),
      },
    ],
    [canAssignments, confirmRemoveTeacherAssignment, lookups, openTeacherModal],
  );

  const homeroomColumns: ColumnsType<HomeroomAssignment> = useMemo(
    () => [
      {
        title: "Teacher name",
        key: "name",
        render: (_, row) => {
          const teacherRecord = row.teacher?.id
            ? (row.teacher as unknown as Record<string, unknown>)
            : lookups.teachers.get(row.teacherId);
          const name = teacherRecord
            ? fullName(teacherRecord)
            : (lookups.teachers.get(row.teacherId)
                ? fullName(lookups.teachers.get(row.teacherId)!)
                : row.teacherId);
          return <NameCell name={name} />;
        },
      },
      {
        title: "Role",
        key: "role",
        render: () => "Homeroom teacher",
      },
      {
        title: "Department",
        key: "department",
        render: (_, row) =>
          row.section?.name ??
          lookups.sections.get(row.sectionId)?.name ??
          "—",
      },
      {
        title: "Contact",
        key: "contact",
        render: (_, row) => {
          const teacherRecord = row.teacher?.id
            ? (row.teacher as unknown as Record<string, unknown>)
            : lookups.teachers.get(row.teacherId);
          const sectionName =
            row.section?.name ??
            lookups.sections.get(row.sectionId)?.name ??
            "—";
          const email = teacherRecord
            ? String(teacherRecord.email ?? sectionName)
            : sectionName;
          return <span className="staffing-page__contact">{email}</span>;
        },
      },
      {
        title: "Status",
        key: "status",
        render: () => <StatusBadge active />,
      },
      {
        title: "Action",
        key: "action",
        render: (_, row) => (
          <div className="staffing-page__row-actions">
            <button
              type="button"
              className="staffing-page__edit"
              title="Edit"
              disabled={!canAssignments}
              onClick={() => openHomeroomModal(row)}
            >
              <EditOutlined />
            </button>
            <button
              type="button"
              className="staffing-page__delete"
              title="Remove"
              disabled={!canAssignments}
              onClick={() => confirmRemoveHomeroomAssignment(row)}
            >
              <DeleteOutlined />
            </button>
          </div>
        ),
      },
    ],
    [canAssignments, confirmRemoveHomeroomAssignment, lookups, openHomeroomModal],
  );

  const emptyText =
    activeTab === "teachers"
      ? "No subject teacher assignments yet. Use Add staff to assign one."
      : "No homeroom teacher assignments yet. Use Add staff to assign one.";

  return (
    <div className="staffing-page">
      <header className="staffing-page__header">
        <Link
          href="/dashboard/academics/calendar"
          className="staffing-page__back"
          aria-label="Go back"
        >
          <LeftOutlined style={{ fontSize: 12 }} />
        </Link>
        <div className="staffing-page__header-body">
          <div className="staffing-page__icon">
            <IdcardOutlined />
          </div>
          <div>
            <h1 className="staffing-page__title">Staff Management</h1>
            <p className="staffing-page__subtitle">
              Manage teaching assignments, administrative roles, and staff
              profiles.
            </p>
          </div>
        </div>
      </header>

      <section className="staffing-page__filters">
        <div className="staffing-page__filter-field">
          <label className="staffing-page__label" htmlFor="staffing-year">
            Working academic year
          </label>
          <Select
            id="staffing-year"
            className="staffing-page__select w-full"
            placeholder="Choose academic year"
            options={yearOptions}
            value={effectiveYearId}
            onChange={(value) => {
              setSelectedYearId(value);
              setTablePage(1);
            }}
          />
        </div>
        <div className="staffing-page__filter-field">
          <label className="staffing-page__label" htmlFor="staffing-dept">
            Department filter
          </label>
          <Select
            id="staffing-dept"
            className="staffing-page__select w-full"
            value={departmentFilter}
            onChange={(value) => {
              setDepartmentFilter(value);
              setTablePage(1);
            }}
            options={[
              { value: "all", label: "All Departments" },
              ...departments.map((dept) => ({ value: dept, label: dept })),
            ]}
          />
        </div>
        <div className="staffing-page__stats">
          <div className="staffing-page__stat">
            <span className="staffing-page__stat-label">Total staff</span>
            <span className="staffing-page__stat-value">{totalStaff}</span>
          </div>
          <div className="staffing-page__stat-divider" aria-hidden />
          <div className="staffing-page__stat">
            <span className="staffing-page__stat-label">Teachers</span>
            <span className="staffing-page__stat-value">{teacherCount}</span>
          </div>
          <div className="staffing-page__stat-divider" aria-hidden />
          <div className="staffing-page__stat">
            <span className="staffing-page__stat-label">Admin</span>
            <span className="staffing-page__stat-value">{adminCount}</span>
          </div>
        </div>
      </section>

      <div className="staffing-page__toolbar">
        <div className="staffing-page__tabs" role="tablist">
          <button
            type="button"
            role="tab"
            aria-selected={activeTab === "teachers"}
            className={`staffing-page__tab ${activeTab === "teachers" ? "staffing-page__tab--active" : ""}`}
            onClick={() => {
              setActiveTab("teachers");
              setTablePage(1);
            }}
          >
            Teachers
          </button>
          <button
            type="button"
            role="tab"
            aria-selected={activeTab === "admin"}
            className={`staffing-page__tab ${activeTab === "admin" ? "staffing-page__tab--active" : ""}`}
            onClick={() => {
              setActiveTab("admin");
              setTablePage(1);
            }}
          >
            Administrative staff
          </button>
        </div>
        <div className="staffing-page__actions">
          <button type="button" className="staffing-page__btn-filter">
            <FilterOutlined />
            Filter
          </button>
          <button
            type="button"
            className="staffing-page__btn-primary"
            disabled={!canAssignments}
            onClick={() =>
              activeTab === "teachers"
                ? openTeacherModal()
                : openHomeroomModal()
            }
          >
            <PlusOutlined />
            Add staff
          </button>
        </div>
      </div>

      <section className="staffing-page__table-card">
        <div className="staffing-page__table-wrap">
          {activeTab === "teachers" ? (
            <DirectoryTable<TeacherAssignment>
              variant="staffing"
              rowKey="id"
              columns={teacherColumns}
              dataSource={paginatedRows as TeacherAssignment[]}
              loading={isLoading && activeTotal === 0}
              locale={{ emptyText }}
              scroll={{ x: "max-content" }}
            />
          ) : (
            <DirectoryTable<HomeroomAssignment>
              variant="staffing"
              rowKey="id"
              columns={homeroomColumns}
              dataSource={paginatedRows as HomeroomAssignment[]}
              loading={isLoading && activeTotal === 0}
              locale={{ emptyText }}
              scroll={{ x: "max-content" }}
            />
          )}
        </div>
        <footer className="staffing-page__footer">
          <span>
            Showing {showingFrom} to {showingTo} of {activeTotal}
          </span>
          <span>
            <button
              type="button"
              className="staffing-page__pager-btn"
              disabled={tablePage <= 1}
              aria-label="Previous page"
              onClick={() => setTablePage((p) => p - 1)}
            >
              <LeftOutlined style={{ fontSize: 14 }} />
            </button>
            <button
              type="button"
              className="staffing-page__pager-btn"
              disabled={tablePage * pageSize >= activeTotal}
              aria-label="Next page"
              onClick={() => setTablePage((p) => p + 1)}
            >
              <RightOutlined style={{ fontSize: 14 }} />
            </button>
          </span>
        </footer>
      </section>

      <Modal
        title={
          editingTeacherAssignment
            ? "Edit subject teacher assignment"
            : "Assign subject teacher"
        }
        open={teacherModalOpen}
        footer={null}
        onCancel={closeTeacherModal}
        afterOpenChange={(open) => {
          if (!open) return;
          if (editingTeacherAssignment) {
            teacherAssignForm.setFieldsValue(
              teacherAssignmentFormValues(
                editingTeacherAssignment,
                (sectionId) => lookups.sections.get(sectionId),
              ),
            );
          } else {
            teacherAssignForm.resetFields();
            teacherAssignForm.setFieldsValue({
              academicYearId: effectiveYearId,
              role: "PRIMARY",
            });
          }
        }}
        destroyOnHidden
      >
        <Form
          form={teacherAssignForm}
          layout="vertical"
          initialValues={{
            academicYearId: effectiveYearId,
            role: "PRIMARY",
          }}
          onFinish={async (values) => {
            try {
              const payload = { ...values };
              delete payload.classLevelId;
              if (editingTeacherAssignment) {
                await updateTeacherAssignment.mutateAsync({
                  id: editingTeacherAssignment.id,
                  ...payload,
                });
                message.success("Assignment updated.");
              } else {
                await createTeacherAssignment.mutateAsync(payload);
                message.success("Subject teacher assigned.");
              }
              closeTeacherModal();
            } catch (error) {
              onError(error);
            }
          }}
        >
          <Form.Item
            name="teacherId"
            label="Teacher"
            rules={[{ required: true }]}
          >
            <Select
              options={staffOptions}
              loading={usersQuery.isFetching}
              showSearch={{ optionFilterProp: "label" }}
              placeholder="Select teacher"
              notFoundContent={
                usersQuery.isFetching
                  ? "Loading teachers…"
                  : "No teacher profiles found."
              }
            />
          </Form.Item>
          <Form.Item
            name="subjectId"
            label="Subject"
            rules={[{ required: true }]}
          >
            <Select
              options={subjectOptions}
              showSearch={{ optionFilterProp: "label" }}
            />
          </Form.Item>
          <Form.Item
            name="classLevelId"
            label="Class level"
            rules={[{ required: true }]}
          >
            <Select
              options={levelOptions}
              onChange={() =>
                teacherAssignForm.setFieldValue("sectionId", undefined)
              }
            />
          </Form.Item>
          <Form.Item
            name="sectionId"
            label="Section"
            rules={[{ required: true }]}
          >
            <Select
              options={teacherSectionOptions}
              disabled={!teacherClassLevelId}
            />
          </Form.Item>
          <Form.Item
            name="academicYearId"
            label="Year"
            rules={[{ required: true }]}
          >
            <Select options={yearOptions} />
          </Form.Item>
          <Form.Item name="academicTermId" label="Term (optional)">
            <Select allowClear options={termOptions} />
          </Form.Item>
          <Form.Item name="role" label="Role">
            <Select
              options={["PRIMARY", "ASSISTANT", "SUBSTITUTE"].map((value) => ({
                value,
                label: value,
              }))}
            />
          </Form.Item>
          <Button
            type="primary"
            htmlType="submit"
            loading={
              createTeacherAssignment.isPending ||
              updateTeacherAssignment.isPending
            }
            block
          >
            {editingTeacherAssignment ? "Save changes" : "Assign teacher"}
          </Button>
        </Form>
      </Modal>

      <Modal
        title={
          editingHomeroomAssignment
            ? "Edit homeroom teacher assignment"
            : "Assign homeroom teacher"
        }
        open={homeroomModalOpen}
        footer={null}
        onCancel={closeHomeroomModal}
        afterOpenChange={(open) => {
          if (!open) return;
          if (editingHomeroomAssignment) {
            homeroomAssignForm.setFieldsValue(
              homeroomAssignmentFormValues(
                editingHomeroomAssignment,
                (sectionId) => lookups.sections.get(sectionId),
              ),
            );
          } else {
            homeroomAssignForm.resetFields();
            homeroomAssignForm.setFieldsValue({
              academicYearId: effectiveYearId,
            });
          }
        }}
        destroyOnHidden
      >
        <Form
          form={homeroomAssignForm}
          layout="vertical"
          initialValues={{ academicYearId: effectiveYearId }}
          onFinish={async (values) => {
            try {
              const payload = { ...values };
              delete payload.classLevelId;
              if (editingHomeroomAssignment) {
                await updateHomeroomAssignment.mutateAsync({
                  id: editingHomeroomAssignment.id,
                  ...payload,
                });
                message.success("Homeroom assignment updated.");
              } else {
                await createHomeroomAssignment.mutateAsync(payload);
                message.success("Homeroom teacher assigned.");
              }
              closeHomeroomModal();
            } catch (error) {
              onError(error);
            }
          }}
        >
          <Form.Item
            name="teacherId"
            label="Staff member"
            rules={[{ required: true }]}
          >
            <Select
              options={staffOptions}
              loading={usersQuery.isFetching}
              showSearch={{ optionFilterProp: "label" }}
              placeholder="Select staff member"
              notFoundContent={
                usersQuery.isFetching
                  ? "Loading staff…"
                  : "No staff profiles found."
              }
            />
          </Form.Item>
          <Form.Item
            name="classLevelId"
            label="Class level"
            rules={[{ required: true }]}
          >
            <Select
              options={levelOptions}
              onChange={() =>
                homeroomAssignForm.setFieldValue("sectionId", undefined)
              }
            />
          </Form.Item>
          <Form.Item
            name="sectionId"
            label="Section"
            rules={[{ required: true }]}
          >
            <Select
              options={homeroomSectionOptions}
              disabled={!homeroomClassLevelId}
            />
          </Form.Item>
          <Form.Item
            name="academicYearId"
            label="Year"
            rules={[{ required: true }]}
          >
            <Select options={yearOptions} />
          </Form.Item>
          <Form.Item name="academicTermId" label="Term (optional)">
            <Select allowClear options={termOptions} />
          </Form.Item>
          <Button
            type="primary"
            htmlType="submit"
            loading={
              createHomeroomAssignment.isPending ||
              updateHomeroomAssignment.isPending
            }
            block
          >
            {editingHomeroomAssignment ? "Save changes" : "Assign homeroom"}
          </Button>
        </Form>
      </Modal>
    </div>
  );
}
