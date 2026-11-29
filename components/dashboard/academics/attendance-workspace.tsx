"use client";

import "./attendance-workspace.css";
import { getApiErrorMessage } from "@/lib/api-error";
import { PERMISSIONS } from "@/lib/constants";
import {
  useLockStudentAttendanceSheet,
  useMarkAllPresentAttendance,
  useSaveStudentAttendanceSheet,
} from "@/store/serverstate/server/academics/mutation";
import {
  attendanceAuditQueryOptions,
  myAttendanceSectionsQueryOptions,
  sectionAttendanceReportQueryOptions,
  studentAttendanceSheetQueryOptions,
} from "@/store/serverstate/server/academics/queries";
import type {
  AttendanceSectionOption,
  SectionEnrollment,
  StudentAttendanceStatus,
  AttendanceUserSummary,
} from "@/store/serverstate/server/academics/types";
import { getSessionUser } from "@/store/uistate/user-session";
import {
  CalendarOutlined,
  LockOutlined,
  SaveOutlined,
} from "@ant-design/icons";
import { useQuery } from "@tanstack/react-query";
import { App, DatePicker, Popconfirm, Select, Spin } from "antd";
import dayjs, { type Dayjs } from "dayjs";
import { startTransition, useEffect, useMemo, useState } from "react";

const ATTENDANCE_STATUSES: StudentAttendanceStatus[] = [
  "PRESENT",
  "ABSENT",
  "LATE",
  "EXCUSED",
];

const STATUS_META: Record<
  StudentAttendanceStatus,
  { label: string; badgeClass: string }
> = {
  PRESENT: { label: "Present", badgeClass: "attendance-page__status-badge--present" },
  ABSENT: { label: "Absent", badgeClass: "attendance-page__status-badge--absent" },
  LATE: { label: "Late", badgeClass: "attendance-page__status-badge--late" },
  EXCUSED: { label: "Excused", badgeClass: "attendance-page__status-badge--excused" },
};

const SHEET_STATUS_META: Record<
  string,
  { label: string; badgeClass: string }
> = {
  DRAFT: { label: "Draft", badgeClass: "attendance-page__sheet-badge--draft" },
  SUBMITTED: {
    label: "Submitted",
    badgeClass: "attendance-page__sheet-badge--submitted",
  },
  LOCKED: { label: "Locked", badgeClass: "attendance-page__sheet-badge--locked" },
};

type AttendanceTab = "sheet" | "report" | "audit";

const { RangePicker } = DatePicker;

function studentName(enrollment: SectionEnrollment) {
  const student = enrollment.student;
  return (
    `${student?.firstName ?? ""} ${student?.lastName ?? ""}`.trim() ||
    student?.admissionNumber ||
    enrollment.studentId
  );
}

function sectionLabel(option: AttendanceSectionOption) {
  const section = option.section;
  const className = section?.classLevel?.name;
  const stream = section?.stream?.name;
  const sectionName = section?.name ?? option.sectionId;
  const year = option.academicYear?.name;
  return [className, stream, sectionName, year].filter(Boolean).join(" - ");
}

function userLabel(user?: AttendanceUserSummary | null) {
  if (!user) return "Not recorded";
  return (
    `${user.firstName ?? ""} ${user.lastName ?? ""}`.trim() ||
    user.email ||
    user.id
  );
}

function formatDateTime(value?: string | null) {
  return value ? dayjs(value).format("MMM D, YYYY h:mm A") : "Not recorded";
}

function AttendanceSegmentedControl({
  value,
  disabled,
  onChange,
}: {
  value: StudentAttendanceStatus;
  disabled?: boolean;
  onChange: (status: StudentAttendanceStatus) => void;
}) {
  return (
    <div className="attendance-page__segmented" role="group" aria-label="Attendance status">
      {ATTENDANCE_STATUSES.map((status) => {
        const isActive = value === status;
        return (
          <button
            key={status}
            type="button"
            disabled={disabled}
            className={`attendance-page__segment ${isActive ? "attendance-page__segment--active" : ""}`}
            aria-pressed={isActive}
            onClick={() => onChange(status)}
          >
            {STATUS_META[status].label}
          </button>
        );
      })}
    </div>
  );
}

export function AttendanceWorkspace() {
  const { message } = App.useApp();
  const [selectedSectionKey, setSelectedSectionKey] = useState<string>();
  const [date, setDate] = useState<Dayjs>(dayjs());
  const [reportRange, setReportRange] = useState<[Dayjs, Dayjs]>([
    dayjs().subtract(6, "day"),
    dayjs(),
  ]);
  const [activeTab, setActiveTab] = useState<AttendanceTab>("sheet");
  const [statusByStudent, setStatusByStudent] = useState<
    Record<string, StudentAttendanceStatus>
  >({});

  const saveAttendance = useSaveStudentAttendanceSheet();
  const markAllPresent = useMarkAllPresentAttendance();
  const lockAttendance = useLockStudentAttendanceSheet();
  const sessionUser = getSessionUser();
  const canManageAttendance = Boolean(
    sessionUser?.permissions?.includes(PERMISSIONS.MANAGE_ATTENDANCE),
  );
  const sectionsQuery = useQuery(myAttendanceSectionsQueryOptions());
  const attendanceSections = useMemo(
    () => sectionsQuery.data ?? [],
    [sectionsQuery.data],
  );

  useEffect(() => {
    if (selectedSectionKey || !attendanceSections.length) return;
    const first = attendanceSections[0];
    startTransition(() => {
      setSelectedSectionKey(`${first.sectionId}:${first.academicYearId}`);
    });
  }, [attendanceSections, selectedSectionKey]);

  const selectedSection = useMemo(
    () =>
      attendanceSections.find(
        (item) =>
          `${item.sectionId}:${item.academicYearId}` === selectedSectionKey,
      ),
    [attendanceSections, selectedSectionKey],
  );

  const sheetQuery = useQuery(
    studentAttendanceSheetQueryOptions(
      selectedSection
        ? {
            sectionId: selectedSection.sectionId,
            academicYearId: selectedSection.academicYearId,
            academicTermId: selectedSection.academicTermId ?? undefined,
            attendanceDate: date.format("YYYY-MM-DD"),
          }
        : undefined,
    ),
  );
  const reportQuery = useQuery(
    sectionAttendanceReportQueryOptions(
      selectedSection
        ? {
            sectionId: selectedSection.sectionId,
            academicYearId: selectedSection.academicYearId,
            academicTermId: selectedSection.academicTermId ?? undefined,
            dateFrom: reportRange[0].format("YYYY-MM-DD"),
            dateTo: reportRange[1].format("YYYY-MM-DD"),
          }
        : undefined,
    ),
  );
  const auditQuery = useQuery(
    attendanceAuditQueryOptions(sheetQuery.data?.session?.id),
  );
  const isSheetLoading = Boolean(selectedSection) && sheetQuery.isFetching;

  const roster = useMemo(
    () => sheetQuery.data?.roster ?? [],
    [sheetQuery.data],
  );
  const existingRecords = useMemo(
    () => sheetQuery.data?.records ?? [],
    [sheetQuery.data],
  );
  const sheetStatus = sheetQuery.data?.session?.status ?? "DRAFT";
  const sheetStatusMeta = SHEET_STATUS_META[String(sheetStatus)] ?? {
    label: String(sheetStatus),
    badgeClass: "attendance-page__sheet-badge--draft",
  };
  const canEditSheet = Boolean(sheetQuery.data?.canEdit);

  useEffect(() => {
    const next: Record<string, StudentAttendanceStatus> = {};
    const existingByStudent = new Map(
      existingRecords.map((record) => [record.studentId, record]),
    );

    for (const enrollment of roster) {
      next[enrollment.studentId] =
        existingByStudent.get(enrollment.studentId)?.attendanceStatus ??
        "PRESENT";
    }

    startTransition(() => {
      setStatusByStudent(next);
    });
  }, [existingRecords, roster]);

  const markAll = (status: StudentAttendanceStatus) => {
    const next = Object.fromEntries(
      roster.map((enrollment) => [enrollment.studentId, status]),
    ) as Record<string, StudentAttendanceStatus>;
    startTransition(() => {
      setStatusByStudent(next);
    });
  };

  const save = async () => {
    if (!selectedSection || !canEditSheet) return;
    try {
      await saveAttendance.mutateAsync({
        sectionId: selectedSection.sectionId,
        academicYearId: selectedSection.academicYearId,
        academicTermId: selectedSection.academicTermId ?? undefined,
        attendanceDate: date.format("YYYY-MM-DD"),
        records: roster.map((enrollment) => ({
          studentId: enrollment.studentId,
          attendanceStatus: statusByStudent[enrollment.studentId] ?? "PRESENT",
        })),
      });
      message.success("Attendance saved.");
    } catch (error) {
      message.error(getApiErrorMessage(error, "Could not save attendance."));
    }
  };

  const markAllPresentAndSave = async () => {
    if (!selectedSection || !canEditSheet) return;
    try {
      await markAllPresent.mutateAsync({
        sectionId: selectedSection.sectionId,
        academicYearId: selectedSection.academicYearId,
        academicTermId: selectedSection.academicTermId ?? undefined,
        attendanceDate: date.format("YYYY-MM-DD"),
      });
      message.success("All students marked present and saved.");
    } catch (error) {
      message.error(
        getApiErrorMessage(error, "Could not mark all students present."),
      );
    }
  };

  const lockSheet = async () => {
    if (!selectedSection) return;
    try {
      await lockAttendance.mutateAsync({
        sectionId: selectedSection.sectionId,
        academicYearId: selectedSection.academicYearId,
        academicTermId: selectedSection.academicTermId ?? undefined,
        attendanceDate: date.format("YYYY-MM-DD"),
      });
      message.success("Attendance sheet locked.");
    } catch (error) {
      message.error(getApiErrorMessage(error, "Could not lock attendance."));
    }
  };

  const emptySheetMessage = sheetQuery.isError
    ? getApiErrorMessage(
        sheetQuery.error,
        "Could not load attendance for this section.",
      )
    : sheetQuery.data?.meta?.rosterEmpty
      ? (sheetQuery.data.meta.hint ??
        "No students enrolled for this section and year.")
      : selectedSection
        ? "No enrolled students found for this section"
        : "Select a section to load the attendance sheet";

  return (
    <div className="attendance-page">
      <header className="attendance-page__header">
        <div className="attendance-page__header-main">
          <span className="attendance-page__icon" aria-hidden>
            <CalendarOutlined />
          </span>
          <div>
            <h1 className="attendance-page__title">Daily attendance</h1>
            <p className="attendance-page__subtitle">
              Open your assigned section, mark the roster, and save the day sheet.
            </p>
          </div>
        </div>
        <div className="attendance-page__header-actions">
          {canManageAttendance && sheetQuery.data?.session ? (
            <Popconfirm
              title="Lock this attendance sheet?"
              description="Only attendance admins can change it after locking."
              okButtonProps={{ loading: lockAttendance.isPending }}
              onConfirm={lockSheet}
            >
              <button
                type="button"
                className="attendance-page__btn"
                disabled={sheetStatus === "LOCKED" || lockAttendance.isPending}
              >
                <LockOutlined />
                Lock sheet
              </button>
            </Popconfirm>
          ) : null}
          <button
            type="button"
            className="attendance-page__btn attendance-page__btn--primary"
            disabled={
              !selectedSection ||
              !roster.length ||
              !canEditSheet ||
              saveAttendance.isPending
            }
            onClick={save}
          >
            <SaveOutlined />
            {saveAttendance.isPending ? "Saving…" : "Save sheet"}
          </button>
        </div>
      </header>

      <section className="attendance-page__filter-bar">
        {sectionsQuery.isError ? (
          <div className="attendance-page__alert attendance-page__alert--error w-full">
            {getApiErrorMessage(
              sectionsQuery.error,
              "Could not load your attendance sections.",
            )}
          </div>
        ) : null}
        <div className="attendance-page__filter-fields">
          <div className="attendance-page__filter-field">
            <Select
              className="attendance-page__select w-full"
              loading={sectionsQuery.isPending}
              placeholder="Select section"
              value={selectedSectionKey}
              onChange={(value) => {
                startTransition(() => {
                  setSelectedSectionKey(value);
                });
              }}
              options={attendanceSections.map((item) => ({
                value: `${item.sectionId}:${item.academicYearId}`,
                label: sectionLabel(item),
              }))}
            />
          </div>
          <div className="attendance-page__filter-field attendance-page__filter-field--date">
            <DatePicker
              className="attendance-page__date w-full"
              value={date}
              onChange={(value) => {
                if (!value) return;
                startTransition(() => {
                  setDate(value);
                });
              }}
            />
          </div>
        </div>
        <div className="attendance-page__filter-actions">
          <button
            type="button"
            className="attendance-page__btn"
            disabled={!roster.length || !canEditSheet}
            onClick={() => markAll("PRESENT")}
          >
            Mark all present
          </button>
          <button
            type="button"
            className="attendance-page__btn"
            disabled={
              !selectedSection ||
              !canEditSheet ||
              markAllPresent.isPending
            }
            onClick={markAllPresentAndSave}
          >
            {markAllPresent.isPending ? "Saving…" : "Mark all present & save"}
          </button>
          <button
            type="button"
            className="attendance-page__btn attendance-page__btn-mark-absent"
            disabled={!roster.length || !canEditSheet}
            onClick={() => markAll("ABSENT")}
          >
            Mark all absent
          </button>
        </div>
      </section>

      <section className="attendance-page__meta">
        <div>
          <span className="attendance-page__meta-label">Sheet status</span>
          <span
            className={`attendance-page__sheet-badge ${sheetStatusMeta.badgeClass}`}
          >
            {sheetStatusMeta.label}
          </span>
        </div>
        <div>
          <span className="attendance-page__meta-label">Submitted by</span>
          <span className="attendance-page__meta-value">
            {userLabel(sheetQuery.data?.session?.submittedBy)}
          </span>
        </div>
        <div>
          <span className="attendance-page__meta-label">Submitted at</span>
          <span className="attendance-page__meta-value attendance-page__meta-value--tabular">
            {formatDateTime(sheetQuery.data?.session?.submittedAt)}
          </span>
        </div>
        <div>
          <span className="attendance-page__meta-label">Last updated by</span>
          <span className="attendance-page__meta-value">
            {userLabel(sheetQuery.data?.session?.lastUpdatedBy)}
          </span>
        </div>
        {sheetQuery.data?.lockedBy ? (
          <div>
            <span className="attendance-page__meta-label">Locked by</span>
            <span className="attendance-page__meta-value">
              {userLabel(sheetQuery.data.lockedBy)}
            </span>
          </div>
        ) : null}
      </section>

      {!canEditSheet && selectedSection ? (
        <div className="attendance-page__alert">
          {sheetQuery.data?.lockReason ??
            (sheetStatus === "LOCKED"
              ? "This attendance sheet is locked."
              : "You can view this official daily sheet, but only the homeroom teacher or attendance admin can edit it.")}
        </div>
      ) : null}

      <nav className="attendance-page__tabs" aria-label="Attendance views">
        <button
          type="button"
          role="tab"
          aria-selected={activeTab === "sheet"}
          className={`attendance-page__tab ${activeTab === "sheet" ? "attendance-page__tab--active" : ""}`}
          onClick={() => setActiveTab("sheet")}
        >
          Attendance Sheet
        </button>
        <button
          type="button"
          role="tab"
          aria-selected={activeTab === "report"}
          className={`attendance-page__tab ${activeTab === "report" ? "attendance-page__tab--active" : ""}`}
          onClick={() => setActiveTab("report")}
        >
          Attendance Report
        </button>
        <button
          type="button"
          role="tab"
          aria-selected={activeTab === "audit"}
          className={`attendance-page__tab ${activeTab === "audit" ? "attendance-page__tab--active" : ""}`}
          onClick={() => setActiveTab("audit")}
        >
          Audit log
        </button>
      </nav>

      {activeTab === "sheet" ? (
        <section className="attendance-page__panel" role="tabpanel">
          <div className="attendance-page__table-wrap">
            {isSheetLoading && !roster.length ? (
              <div className="attendance-page__loading">
                <Spin />
              </div>
            ) : roster.length === 0 ? (
              <div className="attendance-page__empty">{emptySheetMessage}</div>
            ) : (
              <table className="attendance-page__table">
                <thead>
                  <tr>
                    <th style={{ width: "33%" }}>Student</th>
                    <th style={{ width: "50%" }}>Attendance</th>
                    <th className="attendance-page__th-right">Status</th>
                  </tr>
                </thead>
                <tbody>
                  {roster.map((enrollment) => {
                    const status =
                      statusByStudent[enrollment.studentId] ?? "PRESENT";
                    const meta = STATUS_META[status];
                    return (
                      <tr key={enrollment.studentId}>
                        <td>
                          <div className="attendance-page__student-name">
                            {studentName(enrollment)}
                          </div>
                          <div className="attendance-page__student-id">
                            {enrollment.student?.admissionNumber ??
                              "No admission number"}
                          </div>
                        </td>
                        <td>
                          <AttendanceSegmentedControl
                            value={status}
                            disabled={!canEditSheet}
                            onChange={(nextStatus) => {
                              startTransition(() => {
                                setStatusByStudent((current) => ({
                                  ...current,
                                  [enrollment.studentId]: nextStatus,
                                }));
                              });
                            }}
                          />
                        </td>
                        <td className="attendance-page__td-right">
                          <span
                            className={`attendance-page__status-badge ${meta.badgeClass}`}
                          >
                            {meta.label}
                          </span>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            )}
          </div>
        </section>
      ) : null}

      {activeTab === "report" ? (
        <section className="attendance-page__panel" role="tabpanel">
          <div className="attendance-page__report-toolbar">
            <RangePicker
              className="attendance-page__report-range"
              value={reportRange}
              onChange={(value) => {
                if (!value?.[0] || !value[1]) return;
                const [start, end] = value as [Dayjs, Dayjs];
                startTransition(() => {
                  setReportRange([start, end]);
                });
              }}
            />
          </div>
          {reportQuery.isError ? (
            <div className="attendance-page__alert attendance-page__alert--error m-4">
              {getApiErrorMessage(
                reportQuery.error,
                "Could not load attendance report.",
              )}
            </div>
          ) : null}
          <div className="attendance-page__table-wrap">
            {reportQuery.isFetching && !reportQuery.data?.days?.length ? (
              <div className="attendance-page__loading">
                <Spin />
              </div>
            ) : !reportQuery.data?.days?.length ? (
              <div className="attendance-page__empty">
                No attendance days found for this range
              </div>
            ) : (
              <table className="attendance-page__table">
                <thead>
                  <tr>
                    <th>Date</th>
                    {ATTENDANCE_STATUSES.map((status) => (
                      <th key={status}>{STATUS_META[status].label}</th>
                    ))}
                    <th>Submitted by</th>
                    <th className="attendance-page__th-right">Status</th>
                  </tr>
                </thead>
                <tbody>
                  {reportQuery.data.days.map((row) => {
                    const meta =
                      SHEET_STATUS_META[String(row.session.status ?? "DRAFT")] ??
                      SHEET_STATUS_META.DRAFT;
                    return (
                      <tr key={row.session.id}>
                        <td className="attendance-page__meta-value--tabular">
                          {dayjs(row.session.attendanceDate).format("MMM D, YYYY")}
                        </td>
                        {ATTENDANCE_STATUSES.map((status) => (
                          <td key={status}>{row.totals[status]}</td>
                        ))}
                        <td>{userLabel(row.session.submittedBy)}</td>
                        <td className="attendance-page__td-right">
                          <span
                            className={`attendance-page__sheet-badge ${meta.badgeClass}`}
                          >
                            {meta.label}
                          </span>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            )}
          </div>
        </section>
      ) : null}

      {activeTab === "audit" ? (
        <section className="attendance-page__panel" role="tabpanel">
          <div className="attendance-page__table-wrap">
            {auditQuery.isFetching && !auditQuery.data?.length ? (
              <div className="attendance-page__loading">
                <Spin />
              </div>
            ) : !auditQuery.data?.length ? (
              <div className="attendance-page__empty">
                {sheetQuery.data?.session
                  ? "No audit changes recorded yet"
                  : "Save this sheet first to create an audit log"}
              </div>
            ) : (
              <table className="attendance-page__table">
                <thead>
                  <tr>
                    <th>Changed at</th>
                    <th>Student</th>
                    <th>Action</th>
                    <th>Change</th>
                    <th>Changed by</th>
                  </tr>
                </thead>
                <tbody>
                  {auditQuery.data.map((row) => (
                    <tr key={row.id}>
                      <td className="attendance-page__meta-value--tabular">
                        {formatDateTime(row.changedAt)}
                      </td>
                      <td>
                        {`${row.student?.firstName ?? ""} ${row.student?.lastName ?? ""}`.trim() ||
                          row.student?.admissionNumber ||
                          "Student"}
                      </td>
                      <td>{row.action}</td>
                      <td>
                        {row.previousStatus ?? "NEW"} → {row.newStatus}
                      </td>
                      <td>{userLabel(row.changedBy)}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            )}
          </div>
        </section>
      ) : null}
    </div>
  );
}
