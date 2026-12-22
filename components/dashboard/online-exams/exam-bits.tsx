import { Badge, type Tone } from "@/components/ui";
import type {
  OnlineExamStatus,
  OnlineExamSummary,
} from "@/store/serverstate/server/online-exams/types";
import dayjs from "dayjs";

// Small pieces the exam screens share: status, dates and names.

export const EXAM_STATUS_LABELS: Record<OnlineExamStatus, string> = {
  DRAFT: "Draft",
  PUBLISHED: "Published",
  CLOSED: "Closed",
  ARCHIVED: "Archived",
};

const EXAM_STATUS_TONES: Record<OnlineExamStatus, Tone> = {
  DRAFT: "neutral",
  PUBLISHED: "success",
  CLOSED: "warning",
  ARCHIVED: "neutral",
};

export function ExamStatusBadge({ status }: { status: OnlineExamStatus }) {
  return <Badge tone={EXAM_STATUS_TONES[status]}>{EXAM_STATUS_LABELS[status]}</Badge>;
}

export function formatWindow(opensAt: string, closesAt: string) {
  const o = dayjs(opensAt);
  const c = dayjs(closesAt);
  return o.isSame(c, "day")
    ? `${o.format("MMM D, HH:mm")} – ${c.format("HH:mm")}`
    : `${o.format("MMM D, HH:mm")} – ${c.format("MMM D, HH:mm")}`;
}

/** "Grade 10 A", or the fallback when the exam no longer has that class. */
export function sectionName(
  exam: Pick<OnlineExamSummary, "sections">,
  sectionId: string,
  fallback = "—",
) {
  const s = exam.sections.find((x) => x.id === sectionId);
  return s ? [s.classLevel, s.stream, s.name].filter(Boolean).join(" ") : fallback;
}

export function studentName(s: { firstName?: string; lastName?: string }) {
  return `${s.firstName ?? ""} ${s.lastName ?? ""}`.trim() || "Student";
}

/** count(1, "point") → "1 point", count(3, "point") → "3 points". */
export function count(n: number, noun: string) {
  return `${n} ${noun}${n === 1 ? "" : "s"}`;
}
