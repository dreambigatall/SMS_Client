"use client";

import "./teaching-dashboard-workspace.css";
import { getApiErrorMessage } from "@/lib/api-error";
import {
  academicYearsQueryOptions,
  teachingDashboardQueryOptions,
} from "@/store/serverstate/server/academics/queries";
import type {
  TeachingDashboardAttendanceSection,
  TeachingDashboardOpenExamPeriod,
  TeachingDashboardPendingAssessment,
} from "@/store/serverstate/server/academics/types";
import {
  BookOutlined,
  CalendarOutlined,
  FileTextOutlined,
  RightOutlined,
  ThunderboltOutlined,
} from "@ant-design/icons";
import { useQuery } from "@tanstack/react-query";
import { Alert, DatePicker, Select, Spin } from "antd";
import dayjs, { type Dayjs } from "dayjs";
import Link from "next/link";
import { startTransition, useEffect, useMemo, useState } from "react";

function sectionLabel(section?: TeachingDashboardAttendanceSection["section"]) {
  return [
    section?.classLevel?.name,
    section?.stream?.name,
    section?.name,
  ]
    .filter(Boolean)
    .join(" - ");
}

function attendanceStatusLabel(status: string) {
  switch (status) {
    case "NOT_STARTED":
      return "Not started";
    case "DRAFT":
      return "Draft";
    case "SUBMITTED":
      return "Submitted";
    case "LOCKED":
      return "Locked";
    default:
      return status;
  }
}

function AttendanceCard({ row }: { row: TeachingDashboardAttendanceSection }) {
  return (
    <Link
      href="/dashboard/academics/attendance"
      className="teaching-dashboard__item teaching-dashboard__item--link"
    >
      <div className="teaching-dashboard__item-main">
        <span className="teaching-dashboard__item-title">
          {sectionLabel(row.section)}
        </span>
        <span className="teaching-dashboard__item-meta">
          {row.responsibility?.replace(/_/g, " ") ?? "Section"} ·{" "}
          {row.markedCount}/{row.rosterCount} marked
        </span>
        {row.meta?.rosterEmpty ? (
          <span className="teaching-dashboard__item-hint">{row.meta.hint}</span>
        ) : null}
      </div>
      <div className="teaching-dashboard__item-side">
        <span
          className={`teaching-dashboard__pill teaching-dashboard__pill--${row.status.toLowerCase()}`}
        >
          {attendanceStatusLabel(row.status)}
        </span>
        {row.missingCount > 0 ? (
          <span className="teaching-dashboard__count">
            {row.missingCount} missing
          </span>
        ) : null}
        <RightOutlined />
      </div>
    </Link>
  );
}

function GradebookCard({
  row,
}: {
  row: TeachingDashboardPendingAssessment;
}) {
  return (
    <Link
      href="/dashboard/academics/gradebook"
      className="teaching-dashboard__item teaching-dashboard__item--link"
    >
      <div className="teaching-dashboard__item-main">
        <span className="teaching-dashboard__item-title">{row.title}</span>
        <span className="teaching-dashboard__item-meta">
          {row.assessmentType.replace(/_/g, " ")} · {row.scoredCount}/
          {row.rosterCount} scored
        </span>
      </div>
      <div className="teaching-dashboard__item-side">
        <span className="teaching-dashboard__count">
          {row.missingCount} missing
        </span>
        <RightOutlined />
      </div>
    </Link>
  );
}

function ExamCard({ row }: { row: TeachingDashboardOpenExamPeriod }) {
  return (
    <Link
      href="/dashboard/academics/exams"
      className="teaching-dashboard__item teaching-dashboard__item--link"
    >
      <div className="teaching-dashboard__item-main">
        <span className="teaching-dashboard__item-title">{row.name}</span>
        <span className="teaching-dashboard__item-meta">
          {row.examStatus} · {row.incompleteGrids} incomplete grids
        </span>
      </div>
      <div className="teaching-dashboard__item-side">
        <span className="teaching-dashboard__count">
          {row.missingScoreCount} missing scores
        </span>
        <RightOutlined />
      </div>
    </Link>
  );
}

export function TeachingDashboardWorkspace() {
  const [date, setDate] = useState<Dayjs>(dayjs());
  const [academicYearId, setAcademicYearId] = useState<string>();

  const yearsQuery = useQuery(academicYearsQueryOptions());
  const dashboardQuery = useQuery(
    teachingDashboardQueryOptions({
      date: date.format("YYYY-MM-DD"),
      academicYearId,
    }),
  );

  useEffect(() => {
    if (academicYearId || !yearsQuery.data?.length) return;
    const current = yearsQuery.data.find((year) => year.isCurrent);
    startTransition(() => {
      setAcademicYearId((current ?? yearsQuery.data[0]).id);
    });
  }, [academicYearId, yearsQuery.data]);

  const dashboard = dashboardQuery.data;
  const attendanceSections = useMemo(
    () =>
      (dashboard?.attendance.sections ?? []).filter(
        (row) =>
          row.status !== "LOCKED" &&
          (row.missingCount > 0 || row.status === "NOT_STARTED"),
      ),
    [dashboard],
  );
  const pendingAssessments = dashboard?.gradebook.pendingAssessments ?? [];
  const openExams = dashboard?.exams.openPeriods ?? [];

  return (
    <div className="teaching-dashboard">
      <header className="teaching-dashboard__header">
        <div className="teaching-dashboard__header-main">
          <span className="teaching-dashboard__icon" aria-hidden>
            <ThunderboltOutlined />
          </span>
          <div>
            <h1 className="teaching-dashboard__title">Daily teaching dashboard</h1>
            <p className="teaching-dashboard__subtitle">
              One place to see attendance, gradebook, and exam work that still
              needs attention today.
            </p>
          </div>
        </div>
        <div className="teaching-dashboard__filters">
          <DatePicker
            className="teaching-dashboard__date"
            value={date}
            onChange={(value) => {
              if (!value) return;
              startTransition(() => setDate(value));
            }}
          />
          <Select
            className="teaching-dashboard__year"
            loading={yearsQuery.isFetching}
            placeholder="Academic year"
            value={academicYearId}
            onChange={(value) => {
              startTransition(() => setAcademicYearId(value));
            }}
            options={(yearsQuery.data ?? []).map((year) => ({
              value: year.id,
              label: year.name,
            }))}
          />
        </div>
      </header>

      {dashboardQuery.isError ? (
        <Alert
          type="error"
          showIcon
          message={getApiErrorMessage(
            dashboardQuery.error,
            "Could not load teaching dashboard.",
          )}
        />
      ) : null}

      {dashboardQuery.isFetching && !dashboard ? (
        <div className="teaching-dashboard__loading">
          <Spin size="large" />
        </div>
      ) : (
        <div className="teaching-dashboard__grid">
          <section className="teaching-dashboard__panel">
            <div className="teaching-dashboard__panel-head">
              <CalendarOutlined />
              <h2>Attendance today</h2>
            </div>
            {attendanceSections.length ? (
              attendanceSections.map((row) => (
                <AttendanceCard
                  key={`${row.sectionId}:${row.academicYearId}`}
                  row={row}
                />
              ))
            ) : (
              <p className="teaching-dashboard__empty">
                No attendance sections need action for this date.
              </p>
            )}
          </section>

          <section className="teaching-dashboard__panel">
            <div className="teaching-dashboard__panel-head">
              <BookOutlined />
              <h2>Pending gradebook scores</h2>
            </div>
            {pendingAssessments.length ? (
              pendingAssessments.map((row) => (
                <GradebookCard key={row.assessmentId} row={row} />
              ))
            ) : (
              <p className="teaching-dashboard__empty">
                No assessments with missing scores.
              </p>
            )}
          </section>

          <section className="teaching-dashboard__panel">
            <div className="teaching-dashboard__panel-head">
              <FileTextOutlined />
              <h2>Open exam periods</h2>
            </div>
            {openExams.length ? (
              openExams.map((row) => (
                <ExamCard key={row.examPeriodId} row={row} />
              ))
            ) : (
              <p className="teaching-dashboard__empty">
                No open exam periods with missing scores.
              </p>
            )}
          </section>
        </div>
      )}
    </div>
  );
}
