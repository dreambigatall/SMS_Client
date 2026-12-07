"use client";

import "./student-exams.css";
import { Badge, Button, confirm, Empty, Notice, Skeleton, type Tone } from "@/components/ui";
import { getApiErrorMessage } from "@/lib/api-error";
import { useStartAttempt } from "@/store/serverstate/server/online-exams/mutation";
import { studentExamsQueryOptions } from "@/store/serverstate/server/online-exams/queries";
import type { StudentExamListItem } from "@/store/serverstate/server/online-exams/types";
import { ClockCircleOutlined, FileDoneOutlined } from "@ant-design/icons";
import { useQuery } from "@tanstack/react-query";
import dayjs from "dayjs";
import relativeTime from "dayjs/plugin/relativeTime";
import { useRouter } from "next/navigation";
import { useId, useState } from "react";
import { isInSeb } from "@/lib/seb";
import { SebLaunchModal } from "./seb-launch-modal";

dayjs.extend(relativeTime);

const AVAILABILITY: Record<
  StudentExamListItem["availability"],
  { tone: Tone; label: string }
> = {
  UPCOMING: { tone: "info", label: "Upcoming" },
  OPEN: { tone: "success", label: "Open now" },
  CLOSED: { tone: "neutral", label: "Closed" },
};

/** Inside SEB the runner lives under /seb (no dashboard chrome). */
export function attemptPath(attemptId: string) {
  return isInSeb()
    ? `/seb/attempt/${attemptId}`
    : `/dashboard/student/exams/attempt/${attemptId}`;
}

/**
 * Opens an attempt. Inside SEB this is a full page load, so SEB computes its
 * key hashes for the exam page itself instead of the page we came from.
 */
function useOpenAttempt() {
  const router = useRouter();
  return (attemptId: string) => {
    const path = attemptPath(attemptId);
    if (isInSeb()) window.location.assign(path);
    else router.push(path);
  };
}

function ExamCard({
  exam,
  onStart,
  onNeedsSeb,
  highlighted,
}: {
  exam: StudentExamListItem;
  onStart: (exam: StudentExamListItem) => void;
  onNeedsSeb: (exam: StudentExamListItem) => void;
  highlighted?: boolean;
}) {
  const openAttempt = useOpenAttempt();
  const tag = AVAILABILITY[exam.availability];
  const last = exam.lastAttempt;
  const finished = last && last.status !== "IN_PROGRESS";
  const needsSeb = exam.sebRequired && !isInSeb();

  const titleId = useId();
  const when =
    exam.availability === "UPCOMING"
      ? `Opens ${dayjs(exam.opensAt).fromNow()} (${dayjs(exam.opensAt).format("MMM D, HH:mm")})`
      : exam.availability === "OPEN"
        ? `Closes ${dayjs(exam.closesAt).fromNow()} (${dayjs(exam.closesAt).format("MMM D, HH:mm")})`
        : `Closed ${dayjs(exam.closesAt).format("MMM D, HH:mm")}`;

  const action =
    needsSeb && (exam.inProgressAttemptId || exam.canStart) ? (
      <Button variant="primary" size="sm" onClick={() => onNeedsSeb(exam)}>
        {exam.inProgressAttemptId ? "Resume in Safe Exam Browser" : "Start in Safe Exam Browser"}
      </Button>
    ) : exam.inProgressAttemptId ? (
      <Button variant="primary" size="sm" onClick={() => openAttempt(exam.inProgressAttemptId!)}>
        Resume
      </Button>
    ) : exam.canStart ? (
      <Button variant="primary" size="sm" onClick={() => onStart(exam)}>
        {exam.attemptsUsed ? "Try again" : "Start"}
      </Button>
    ) : finished ? (
      <Button size="sm" onClick={() => openAttempt(last.id)}>
        View result
      </Button>
    ) : null;

  return (
    <li>
      <article className="exam-card" aria-labelledby={titleId} data-highlighted={highlighted ? "" : undefined}>
        <header className="exam-card-head">
          <h3 id={titleId} className="exam-card-title">
            {exam.title}
          </h3>
          <div className="exam-card-badges">
            <Badge tone={tag.tone}>{tag.label}</Badge>
            {exam.sebRequired ? <Badge tone="info">Safe Exam Browser</Badge> : null}
          </div>
        </header>
        <p className="exam-card-meta">
          {exam.subject?.name ?? "No subject"} · {exam.questionCount} questions · {exam.totalPoints} points
        </p>
        <p className="exam-card-when">
          <ClockCircleOutlined aria-hidden="true" /> {exam.durationMinutes} minutes · {when}
        </p>
        <p className="exam-card-meta">
          Attempts: {exam.attemptsUsed} of {exam.maxAttempts}
          {finished && last.score !== null ? ` · Last score ${last.score} / ${last.maxScore}` : ""}
          {finished && last.gradingStatus === "NEEDS_MANUAL" ? " · waiting for your teacher to finish marking" : ""}
        </p>
        {action ? <div className="exam-card-action">{action}</div> : null}
      </article>
    </li>
  );
}

export function StudentExamList({
  limit,
  highlightExamId,
}: {
  limit?: number;
  highlightExamId?: string;
}) {
  const openAttempt = useOpenAttempt();
  const examsQuery = useQuery(studentExamsQueryOptions());
  const startAttempt = useStartAttempt();
  const [sebExam, setSebExam] = useState<StudentExamListItem | null>(null);

  if (examsQuery.isPending) return <Skeleton active />;
  if (examsQuery.isError) {
    return (
      <Notice tone="danger">
        {getApiErrorMessage(examsQuery.error, "Your exams could not be loaded. Try again later.")}
      </Notice>
    );
  }

  const exams = [...(examsQuery.data ?? [])].sort((a, b) => {
    if (a.id === highlightExamId) return -1;
    if (b.id === highlightExamId) return 1;
    const rank = { OPEN: 0, UPCOMING: 1, CLOSED: 2 } as const;
    return rank[a.availability] - rank[b.availability];
  });
  const shown = limit ? exams.slice(0, limit) : exams;

  if (!shown.length) {
    return (
      <Empty
        image={<FileDoneOutlined className="exam-list-empty-icon" aria-hidden="true" />}
        description="No exams have been assigned to your class yet."
      />
    );
  }

  const askToStart = (exam: StudentExamListItem) =>
    void confirm({
      title: `Start ${exam.title}?`,
      description: `You will have ${exam.durationMinutes} minutes. The timer starts now and keeps running even if you close the page.`,
      body: (
        <>
          <p className="exam-start-note">
            Answers save by themselves. When time runs out, your exam is handed in for you. Leaving the exam
            window is recorded.
          </p>
          {exam.instructions ? <p className="exam-start-instructions">{exam.instructions}</p> : null}
        </>
      ),
      confirmLabel: "Start exam",
      pendingLabel: "Starting…",
      action: async () => {
        try {
          const view = await startAttempt.mutateAsync(exam.id);
          openAttempt(view.attempt.id);
        } catch (e) {
          throw new Error(getApiErrorMessage(e, "Could not start the exam."));
        }
      },
    });

  return (
    <>
      <ul className="exam-list" aria-label="Exams">
        {shown.map((exam) => (
          <ExamCard
            key={exam.id}
            exam={exam}
            onStart={askToStart}
            onNeedsSeb={setSebExam}
            highlighted={exam.id === highlightExamId}
          />
        ))}
      </ul>
      <SebLaunchModal exam={sebExam} onClose={() => setSebExam(null)} />
    </>
  );
}
