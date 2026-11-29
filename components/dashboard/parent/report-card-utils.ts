export type ReportCardGrade =
  | string
  | null
  | undefined
  | {
      label?: string;
      remark?: string | null;
      minScore?: number;
      maxScore?: number;
    };

export type ReportCardSubjectRow = {
  subject?: { id?: string; name?: string };
  finalScore?: number | null;
  grade?: ReportCardGrade;
  message?: string | null;
};

export function formatGradeLabel(grade?: ReportCardGrade) {
  if (!grade) return "—";
  if (typeof grade === "string") return grade;
  return grade.label ?? "—";
}

export function formatScore(value?: number | null) {
  return typeof value === "number" && Number.isFinite(value)
    ? value.toFixed(1)
    : "—";
}

export function subjectRowKey(row: ReportCardSubjectRow) {
  return row.subject?.id ?? row.subject?.name ?? "subject-row";
}
