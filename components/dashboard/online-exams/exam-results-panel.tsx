"use client";

import {
  Badge,
  Button,
  DataTable,
  LoadError,
  MetricCard,
  MetricGrid,
  toast,
} from "@/components/ui";
import { getApiErrorMessage } from "@/lib/api-error";
import { useExtendAttempt } from "@/store/serverstate/server/online-exams/mutation";
import { onlineExamAttemptsQueryOptions } from "@/store/serverstate/server/online-exams/queries";
import type { AttemptSummary } from "@/store/serverstate/server/online-exams/types";
import {
  BarChartOutlined,
  CheckCircleOutlined,
  EditOutlined,
  FormOutlined,
  WarningOutlined,
} from "@ant-design/icons";
import { useQuery } from "@tanstack/react-query";
import dayjs from "dayjs";
import { useMemo, useState } from "react";
import { AttemptDrawer, AttemptStatusBadge } from "./attempt-drawer";
import { studentName } from "./exam-bits";
import { ExtraMinutesPopover } from "./extra-minutes-popover";
import { PushScoresModal } from "./push-scores-modal";

function ExtendTimeButton({ examId, attempt }: { examId: string; attempt: AttemptSummary }) {
  const extend = useExtendAttempt();
  return (
    <ExtraMinutesPopover
      trigger="Extend time"
      triggerLabel={`Extend time for ${studentName(attempt.student)}`}
      title="Give this student more time"
      reasonLabel="Reason, e.g. power cut (optional)"
      initialMinutes={10}
      max={240}
      submitLabel="Extend"
      pending={extend.isPending}
      onSubmit={async (minutes, reason) => {
        try {
          const res = await extend.mutateAsync({
            examId,
            attemptId: attempt.id,
            minutes,
            reason: reason || undefined,
          });
          toast.success(`New deadline ${dayjs(res.deadlineAt).format("HH:mm:ss")}`);
          return true;
        } catch (e) {
          toast.error(getApiErrorMessage(e, "Could not extend time."));
          return false;
        }
      }}
    />
  );
}

export function ExamResultsPanel({ examId }: { examId: string }) {
  const attemptsQuery = useQuery({
    ...onlineExamAttemptsQueryOptions(examId),
    refetchInterval: 30_000,
  });
  const [openAttemptId, setOpenAttemptId] = useState<string | null>(null);
  const [pushOpen, setPushOpen] = useState(false);
  const exam = attemptsQuery.data?.exam;
  const examClosed =
    !!exam &&
    (exam.status === "CLOSED" ||
      exam.status === "ARCHIVED" ||
      dayjs(exam.closesAt).isBefore(dayjs()));
  const attempts = useMemo(() => attemptsQuery.data?.attempts ?? [], [attemptsQuery.data]);

  const stats = useMemo(() => {
    const done = attempts.filter(
      (a) => a.status === "SUBMITTED" || a.status === "AUTO_SUBMITTED",
    );
    const scored = done.filter((a) => a.score !== null);
    const avg = scored.length
      ? scored.reduce((sum, a) => sum + (a.score ?? 0), 0) / scored.length
      : null;
    return {
      inProgress: attempts.filter((a) => a.status === "IN_PROGRESS").length,
      submitted: done.length,
      needsMarking: done.filter((a) => a.gradingStatus === "NEEDS_MANUAL").length,
      average: avg === null ? undefined : Math.round(avg * 100) / 100,
    };
  }, [attempts]);

  // A failed refresh keeps the last list on screen; only a first load with nothing to show says so.
  if (attemptsQuery.isError && !attemptsQuery.data) {
    return (
      <LoadError
        message={getApiErrorMessage(attemptsQuery.error, "The results could not be loaded.")}
        onRetry={attemptsQuery.refetch}
      />
    );
  }
  const loading = attemptsQuery.isPending;

  return (
    <div className="ox-stack">
      <div className="ox-toolbar">
        <p className="ox-text">
          {examClosed
            ? "The exam is closed. Send the scores so they count in results and report cards."
            : "Scores can be sent to the gradebook once the exam closes."}
        </p>
        <Button variant="primary" disabled={!examClosed} onClick={() => setPushOpen(true)}>
          Send scores to gradebook
        </Button>
      </div>
      <MetricGrid label="Results so far">
        <MetricCard label="In progress" value={stats.inProgress} icon={<FormOutlined />} tone="blue" loading={loading} />
        <MetricCard label="Submitted" value={stats.submitted} icon={<CheckCircleOutlined />} tone="green" loading={loading} />
        <MetricCard label="Needs marking" value={stats.needsMarking} icon={<EditOutlined />} tone="amber" loading={loading} />
        <MetricCard
          label="Average score"
          value={stats.average}
          hint={exam ? `Out of ${exam.totalPoints}` : undefined}
          icon={<BarChartOutlined />}
          tone="violet"
          loading={loading}
        />
      </MetricGrid>
      <DataTable<AttemptSummary>
        framed
        rowKey="id"
        loading={loading}
        dataSource={attempts}
        scroll={{ x: 900 }}
        pagination={{ pageSize: 20, hideOnSinglePage: true, showSizeChanger: false }}
        emptyText="No one has started yet."
        onRow={(row) => ({ onClick: () => setOpenAttemptId(row.id), className: "ox-row" })}
        columns={[
          {
            title: "Student",
            key: "student",
            render: (_, a) => (
              <>
                <button
                  type="button"
                  className="ui-row-link"
                  aria-label={`Open ${studentName(a.student)}, attempt ${a.attemptNumber}`}
                  onClick={(e) => {
                    e.stopPropagation();
                    setOpenAttemptId(a.id);
                  }}
                >
                  {studentName(a.student)}
                </button>
                <span className="ui-cell-note">
                  {[a.student.admissionNumber, `attempt ${a.attemptNumber}`].filter(Boolean).join(" · ")}
                </span>
              </>
            ),
          },
          {
            title: "Status",
            key: "status",
            render: (_, a) => (
              <span className="ox-badges">
                <AttemptStatusBadge status={a.status} />
                {a.gradingStatus === "NEEDS_MANUAL" ? <Badge tone="warning">Needs marking</Badge> : null}
              </span>
            ),
          },
          {
            title: "Score",
            key: "score",
            render: (_, a) => (a.score === null ? "—" : `${a.score} / ${a.maxScore}`),
          },
          {
            title: "Time",
            key: "time",
            render: (_, a) => (
              <>
                {dayjs(a.startedAt).format("MMM D, HH:mm")}
                <span className="ui-cell-note">
                  {a.submittedAt ? `submitted ${dayjs(a.submittedAt).format("HH:mm")}` : "not submitted"}
                </span>
              </>
            ),
          },
          {
            title: "Browser",
            dataIndex: "startedInSeb",
            render: (inSeb?: boolean) =>
              inSeb ? <Badge tone="info">SEB</Badge> : <Badge>Normal</Badge>,
          },
          {
            title: "Flags",
            dataIndex: "flaggedEvents",
            render: (n?: number) =>
              n ? (
                <Badge
                  tone="danger"
                  title="Left the exam window, exited fullscreen or sent answers late"
                >
                  <WarningOutlined aria-hidden="true" /> {n}
                </Badge>
              ) : (
                "—"
              ),
          },
          {
            title: <span className="sr-only">Actions</span>,
            key: "actions",
            width: 150,
            render: (_, a) =>
              a.status === "IN_PROGRESS" ? (
                <span onClick={(e) => e.stopPropagation()}>
                  <ExtendTimeButton examId={examId} attempt={a} />
                </span>
              ) : null,
          },
        ]}
      />
      <AttemptDrawer
        examId={examId}
        attemptId={openAttemptId}
        onClose={() => setOpenAttemptId(null)}
      />
      {exam ? <PushScoresModal exam={exam} open={pushOpen} onClose={() => setPushOpen(false)} /> : null}
    </div>
  );
}
