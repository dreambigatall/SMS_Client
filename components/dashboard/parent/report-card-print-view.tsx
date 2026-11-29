"use client";

import type { ParentPublishedReportCard } from "@/store/serverstate/server/parent-portal/queries";
import { BRAND_NAME } from "@/lib/constants";
import {
  formatGradeLabel,
  formatScore,
  subjectRowKey,
  type ReportCardSubjectRow,
} from "@/components/dashboard/parent/report-card-utils";
import { Typography } from "antd";
import dayjs from "dayjs";

type ReportCardSnapshot = {
  subjects?: ReportCardSubjectRow[];
  attendance?: { totals?: Record<string, number> };
  summary?: {
    averageScore?: number | null;
    completeSubjectCount?: number;
    subjectCount?: number;
  };
};

export function ReportCardPrintView({
  report,
}: {
  report: ParentPublishedReportCard;
}) {
  const snapshot = report.snapshot as ReportCardSnapshot;
  const studentName =
    `${report.student.firstName ?? ""} ${report.student.lastName ?? ""}`.trim() ||
    report.student.admissionNumber;
  const termLabel = [report.academicYear?.name, report.academicTerm?.name]
    .filter(Boolean)
    .join(" · ");

  return (
    <div className="report-card-print">
      <header className="report-card-print__header">
        <Typography.Title level={3} style={{ margin: 0 }}>
          {BRAND_NAME}
        </Typography.Title>
        <Typography.Text type="secondary">Official published report card</Typography.Text>
      </header>

      <section className="report-card-print__meta">
        <p>
          <strong>Student:</strong> {studentName}
        </p>
        <p>
          <strong>Admission #:</strong> {report.student.admissionNumber ?? "—"}
        </p>
        <p>
          <strong>Period:</strong> {termLabel || "—"}
        </p>
        <p>
          <strong>Section:</strong> {report.section?.name ?? "—"}
        </p>
        <p>
          <strong>Published:</strong>{" "}
          {report.publishedAt
            ? dayjs(report.publishedAt).format("MMMM D, YYYY")
            : "—"}
        </p>
        <p>
          <strong>Overall average:</strong>{" "}
          {report.averageScore ?? formatScore(snapshot.summary?.averageScore)}
        </p>
      </section>

      <table className="report-card-print__table">
        <thead>
          <tr>
            <th>Subject</th>
            <th>Score</th>
            <th>Grade</th>
          </tr>
        </thead>
        <tbody>
          {(snapshot.subjects ?? []).map((row) => (
            <tr key={subjectRowKey(row)}>
              <td>{row.subject?.name ?? "Subject"}</td>
              <td>{formatScore(row.finalScore)}</td>
              <td>{formatGradeLabel(row.grade)}</td>
            </tr>
          ))}
        </tbody>
      </table>

      {snapshot.attendance?.totals ? (
        <section className="report-card-print__attendance">
          <Typography.Title level={5}>Attendance summary</Typography.Title>
          <p>
            Present: {snapshot.attendance.totals.PRESENT ?? 0} · Absent:{" "}
            {snapshot.attendance.totals.ABSENT ?? 0} · Late:{" "}
            {snapshot.attendance.totals.LATE ?? 0} · Excused:{" "}
            {snapshot.attendance.totals.EXCUSED ?? 0}
          </p>
        </section>
      ) : null}

      <footer className="report-card-print__footer">
        Generated from the school portal. This is an official published record.
      </footer>
    </div>
  );
}

export function printReportCard() {
  window.print();
}
