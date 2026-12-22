"use client";

import {
  Badge,
  Button,
  Facts,
  LoadError,
  Modal,
  Panel,
  PointsInput,
  Skeleton,
  TextareaField,
  toast,
  type Tone,
} from "@/components/ui";
import { getApiErrorMessage } from "@/lib/api-error";
import { useGradeAttempt } from "@/store/serverstate/server/online-exams/mutation";
import { onlineExamAttemptDetailQueryOptions } from "@/store/serverstate/server/online-exams/queries";
import type {
  AnswerValue,
  AttemptDetail,
  AttemptStatus,
} from "@/store/serverstate/server/online-exams/types";
import { useQuery } from "@tanstack/react-query";
import dayjs from "dayjs";
import { useState } from "react";
import { studentName } from "./exam-bits";

type AttemptQuestion = AttemptDetail["questions"][number];
type Mark = { awardedPoints?: number; feedback?: string };

const ATTEMPT_STATUS: Record<AttemptStatus, { tone: Tone; label: string }> = {
  IN_PROGRESS: { tone: "info", label: "In progress" },
  SUBMITTED: { tone: "success", label: "Submitted" },
  AUTO_SUBMITTED: { tone: "warning", label: "Auto-submitted" },
  VOIDED: { tone: "danger", label: "Voided" },
};

export function AttemptStatusBadge({ status }: { status: AttemptStatus }) {
  const known = ATTEMPT_STATUS[status];
  return <Badge tone={known?.tone}>{known?.label ?? status}</Badge>;
}

const EVENT_LABELS: Record<string, string> = {
  STARTED: "Started the exam",
  RESUMED: "Came back to the exam",
  SUBMITTED: "Submitted",
  AUTO_SUBMITTED: "Submitted automatically",
  LATE_ANSWER_REJECTED: "Late answer refused",
  MANUALLY_GRADED: "Marked by a teacher",
  SEB_CHECK_FAILED: "Safe Exam Browser check failed",
  TIME_EXTENDED: "Given more time",
  FOCUS_LOST: "Left the exam window",
  FOCUS_RETURNED: "Returned to the exam window",
  FULLSCREEN_EXIT: "Left full screen",
  COPY_PASTE_BLOCKED: "Copy or paste blocked",
  RECONNECTED: "Reconnected",
};

const FLAGGED_EVENTS = new Set([
  "FOCUS_LOST",
  "SEB_CHECK_FAILED",
  "FULLSCREEN_EXIT",
  "LATE_ANSWER_REJECTED",
]);

function optionTexts(q: AttemptQuestion, ids: string[]) {
  return ids.map((id) => q.options.find((o) => o.id === id)?.text ?? id).join(", ");
}

function describeAnswer(q: AttemptQuestion, answer: AnswerValue | null) {
  if (!answer) return "No answer";
  if (q.type === "SHORT_ANSWER") return answer.text?.trim() ? answer.text : "Blank";
  const chosen = answer.optionIds ?? (answer.optionId ? [answer.optionId] : []);
  return chosen.length ? optionTexts(q, chosen) : "No answer";
}

function QuestionResult({
  question: q,
  number,
  editable,
  mark,
  onMark,
}: {
  question: AttemptQuestion;
  number: number;
  editable: boolean;
  mark?: Mark;
  onMark: (patch: Mark) => void;
}) {
  const pending = q.needsManualGrading;
  return (
    <li className="ox-question" data-pending={pending ? "" : undefined}>
      <div className="ox-question-head">
        <div className="ox-badges">
          <h3 className="ox-question-title">Question {number}</h3>
          {pending ? (
            <Badge tone="warning">Needs marking</Badge>
          ) : q.isCorrect === true ? (
            <Badge tone="success">Correct</Badge>
          ) : q.isCorrect === false ? (
            <Badge tone="danger">Wrong</Badge>
          ) : null}
        </div>
        {editable ? (
          <PointsInput
            label={`Points for question ${number}`}
            max={q.points}
            value={mark && "awardedPoints" in mark ? (mark.awardedPoints ?? null) : q.awardedPoints}
            onValueChange={(points) => onMark({ awardedPoints: points ?? undefined })}
            suffix={`/ ${q.points}`}
          />
        ) : (
          <Badge>
            {q.awardedPoints ?? "—"} / {q.points}
          </Badge>
        )}
      </div>
      <p className="ox-prompt">{q.prompt}</p>
      <dl className="ox-answer">
        <dt>Answer</dt>
        <dd>{describeAnswer(q, q.answer)}</dd>
        {q.type !== "SHORT_ANSWER" ? (
          <>
            <dt>Correct</dt>
            <dd>{optionTexts(q, q.correctOptionIds)}</dd>
          </>
        ) : q.acceptedAnswers.length ? (
          <>
            <dt>Accepted</dt>
            <dd>{q.acceptedAnswers.join(" / ")}</dd>
          </>
        ) : null}
        {!editable && q.feedback ? (
          <>
            <dt>Feedback</dt>
            <dd>{q.feedback}</dd>
          </>
        ) : null}
      </dl>
      {editable ? (
        <TextareaField
          label="Feedback for the student (optional)"
          className="ox-grow"
          rows={1}
          maxLength={1000}
          value={mark?.feedback ?? q.feedback ?? ""}
          onValueChange={(feedback) =>
            onMark({
              // Feedback is saved with a mark: keep the one already there.
              awardedPoints: mark?.awardedPoints ?? q.awardedPoints ?? undefined,
              feedback,
            })
          }
        />
      ) : null}
    </li>
  );
}

/** One student's attempt: score, answers, marking and what happened during the exam. */
export function AttemptDrawer({
  examId,
  attemptId,
  onClose,
}: {
  examId: string;
  attemptId: string | null;
  onClose: () => void;
}) {
  const detailQuery = useQuery({
    ...onlineExamAttemptDetailQueryOptions(examId, attemptId ?? ""),
    enabled: Boolean(attemptId),
  });
  const gradeAttempt = useGradeAttempt();
  const [draft, setDraft] = useState<Record<string, Mark>>({});

  const detail = attemptId ? detailQuery.data : undefined;
  const attempt = detail?.attempt;
  const finished = attempt?.status === "SUBMITTED" || attempt?.status === "AUTO_SUBMITTED";
  const entries = Object.entries(draft);
  const grades = entries.flatMap(([questionId, mark]) =>
    mark.awardedPoints === undefined
      ? []
      : [{ questionId, awardedPoints: mark.awardedPoints, feedback: mark.feedback }],
  );
  const missingPoints = entries.length > grades.length;

  const save = async () => {
    if (!attemptId || !grades.length) return;
    try {
      await gradeAttempt.mutateAsync({ examId, attemptId, grades });
      setDraft({});
      toast.success("Marks saved.");
    } catch (e) {
      toast.error(getApiErrorMessage(e, "Could not save marks."));
    }
  };

  return (
    <Modal
      open={Boolean(attemptId)}
      onOpenChange={(next) => {
        if (next) return;
        setDraft({});
        onClose();
      }}
      placement="side"
      title={attempt ? `${studentName(attempt.student)}, attempt ${attempt.attemptNumber}` : "Attempt"}
      footer={
        finished ? (
          <>
            {missingPoints ? (
              <span className="ox-hint ox-warn">Give points for every question you changed.</span>
            ) : null}
            <Button
              variant="primary"
              disabled={!grades.length || missingPoints || gradeAttempt.isPending}
              onClick={save}
            >
              {gradeAttempt.isPending ? "Saving…" : "Save marks"}
            </Button>
          </>
        ) : null
      }
    >
      {detailQuery.isError ? (
        <LoadError
          message={getApiErrorMessage(detailQuery.error, "This attempt could not be loaded.")}
          onRetry={detailQuery.refetch}
        />
      ) : !detail || !attempt ? (
        <Skeleton active />
      ) : (
        <div className="ox-stack">
          <Facts
            items={[
              { label: "Score", value: `${attempt.score ?? "—"} / ${attempt.maxScore}` },
              { label: "Status", value: <AttemptStatusBadge status={attempt.status} /> },
              { label: "Started", value: dayjs(attempt.startedAt).format("MMM D, HH:mm:ss") },
              {
                label: "Submitted",
                value: attempt.submittedAt ? dayjs(attempt.submittedAt).format("MMM D, HH:mm:ss") : "—",
              },
            ]}
          />
          <ol className="ox-question-list">
            {detail.questions.map((q, index) => (
              <QuestionResult
                key={q.id}
                question={q}
                number={index + 1}
                editable={finished && (q.type === "SHORT_ANSWER" || q.needsManualGrading)}
                mark={draft[q.id]}
                onMark={(patch) => setDraft((d) => ({ ...d, [q.id]: { ...d[q.id], ...patch } }))}
              />
            ))}
          </ol>
          <Panel title="Activity log">
            {detail.events.length ? (
              <ul className="ox-log">
                {detail.events.map((e) => (
                  <li key={e.id} data-flag={FLAGGED_EVENTS.has(e.type) ? "" : undefined}>
                    <span>{EVENT_LABELS[e.type] ?? e.type}</span>
                    <time dateTime={e.createdAt}>
                      {dayjs(e.createdAt).format("HH:mm:ss")}
                      {e.ipAddress ? ` · ${e.ipAddress}` : ""}
                    </time>
                  </li>
                ))}
              </ul>
            ) : (
              <p className="ox-text">Nothing recorded.</p>
            )}
          </Panel>
        </div>
      )}
    </Modal>
  );
}
