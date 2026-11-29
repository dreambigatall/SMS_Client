"use client";

import { getApiErrorMessage } from "@/lib/api-error";
import {
  useExtendAttempt,
  useGradeAttempt,
} from "@/store/serverstate/server/online-exams/mutation";
import { PushScoresModal } from "./push-scores-modal";
import {
  onlineExamAttemptDetailQueryOptions,
  onlineExamAttemptsQueryOptions,
} from "@/store/serverstate/server/online-exams/queries";
import type {
  AnswerValue,
  AttemptDetail,
  AttemptSummary,
} from "@/store/serverstate/server/online-exams/types";
import {
  CheckCircleTwoTone,
  CloseCircleTwoTone,
  ExclamationCircleOutlined,
  WarningOutlined,
} from "@ant-design/icons";
import { useQuery } from "@tanstack/react-query";
import {
  App,
  Button,
  Card,
  Drawer,
  Empty,
  Input,
  InputNumber,
  Popover,
  Skeleton,
  Space,
  Statistic,
  Table,
  Tag,
  Timeline,
  Tooltip,
  Typography,
} from "antd";
import dayjs from "dayjs";
import { useMemo, useState } from "react";

const ATTEMPT_STATUS: Record<string, { color: string; label: string }> = {
  IN_PROGRESS: { color: "blue", label: "In progress" },
  SUBMITTED: { color: "green", label: "Submitted" },
  AUTO_SUBMITTED: { color: "orange", label: "Auto-submitted" },
  VOIDED: { color: "red", label: "Voided" },
};

function studentName(s: AttemptSummary["student"]) {
  return `${s.firstName ?? ""} ${s.lastName ?? ""}`.trim() || "Student";
}

function describeAnswer(
  q: AttemptDetail["questions"][number],
  answer: AnswerValue | null,
) {
  if (!answer) return <Typography.Text type="secondary">No answer</Typography.Text>;
  if (q.type === "SHORT_ANSWER") {
    return answer.text?.trim() ? (
      <span className="whitespace-pre-wrap">{answer.text}</span>
    ) : (
      <Typography.Text type="secondary">Blank</Typography.Text>
    );
  }
  const chosen = answer.optionIds ?? (answer.optionId ? [answer.optionId] : []);
  if (!chosen.length) {
    return <Typography.Text type="secondary">No answer</Typography.Text>;
  }
  return chosen
    .map((id) => q.options.find((o) => o.id === id)?.text ?? id)
    .join(", ");
}

function AttemptDrawer({
  examId,
  attemptId,
  onClose,
}: {
  examId: string;
  attemptId: string | null;
  onClose: () => void;
}) {
  const { message } = App.useApp();
  const detailQuery = useQuery({
    ...onlineExamAttemptDetailQueryOptions(examId, attemptId ?? ""),
    enabled: Boolean(attemptId),
  });
  const gradeAttempt = useGradeAttempt();
  const [draft, setDraft] = useState<
    Record<string, { awardedPoints?: number; feedback?: string }>
  >({});

  const detail = detailQuery.data;
  const finished =
    detail?.attempt.status === "SUBMITTED" ||
    detail?.attempt.status === "AUTO_SUBMITTED";
  const dirty = Object.keys(draft).length > 0;

  return (
    <Drawer
      open={Boolean(attemptId)}
      onClose={() => {
        setDraft({});
        onClose();
      }}
      width={760}
      title={
        detail
          ? `${studentName(detail.attempt.student)} — attempt ${detail.attempt.attemptNumber}`
          : "Attempt"
      }
      extra={
        finished ? (
          <Button
            type="primary"
            disabled={!dirty}
            loading={gradeAttempt.isPending}
            onClick={async () => {
              const grades = Object.entries(draft)
                .filter(([, v]) => v.awardedPoints !== undefined)
                .map(([questionId, v]) => ({
                  questionId,
                  awardedPoints: v.awardedPoints as number,
                  feedback: v.feedback,
                }));
              if (!grades.length) return;
              try {
                await gradeAttempt.mutateAsync({ examId, attemptId: attemptId!, grades });
                setDraft({});
                message.success("Marks saved.");
              } catch (e) {
                message.error(getApiErrorMessage(e, "Could not save marks."));
              }
            }}
          >
            Save marks
          </Button>
        ) : null
      }
    >
      {!detail ? (
        <Skeleton active />
      ) : (
        <div className="space-y-4">
          <Space size="large" wrap>
            <Statistic
              title="Score"
              value={detail.attempt.score ?? "—"}
              suffix={`/ ${detail.attempt.maxScore}`}
            />
            <Statistic
              title="Status"
              valueRender={() => (
                <Tag color={ATTEMPT_STATUS[detail.attempt.status]?.color}>
                  {ATTEMPT_STATUS[detail.attempt.status]?.label}
                </Tag>
              )}
            />
            <Statistic
              title="Started"
              value={dayjs(detail.attempt.startedAt).format("MMM D, HH:mm:ss")}
            />
            <Statistic
              title="Submitted"
              value={
                detail.attempt.submittedAt
                  ? dayjs(detail.attempt.submittedAt).format("HH:mm:ss")
                  : "—"
              }
            />
          </Space>

          {detail.questions.map((q, index) => {
            const pending = q.needsManualGrading;
            const editable = finished && (q.type === "SHORT_ANSWER" || pending);
            const current = draft[q.id];
            return (
              <Card
                key={q.id}
                size="small"
                className={pending ? "border-amber-300" : undefined}
                title={
                  <Space>
                    {q.isCorrect === true ? (
                      <CheckCircleTwoTone twoToneColor="#16a34a" />
                    ) : q.isCorrect === false ? (
                      <CloseCircleTwoTone twoToneColor="#dc2626" />
                    ) : (
                      <ExclamationCircleOutlined className="text-amber-600" />
                    )}
                    <span>Question {index + 1}</span>
                    {pending ? <Tag color="gold">Needs marking</Tag> : null}
                  </Space>
                }
                extra={
                  editable ? (
                    <InputNumber
                      min={0}
                      max={q.points}
                      step={0.5}
                      value={current?.awardedPoints ?? q.awardedPoints ?? undefined}
                      placeholder="pts"
                      addonAfter={`/ ${q.points}`}
                      style={{ width: 140 }}
                      onChange={(v) =>
                        setDraft((d) => ({
                          ...d,
                          [q.id]: {
                            ...d[q.id],
                            awardedPoints: v === null ? undefined : Number(v),
                          },
                        }))
                      }
                    />
                  ) : (
                    <Tag>
                      {q.awardedPoints ?? "—"} / {q.points}
                    </Tag>
                  )
                }
              >
                <Typography.Paragraph className="whitespace-pre-wrap !mb-2">
                  {q.prompt}
                </Typography.Paragraph>
                <div className="text-sm">
                  <Typography.Text type="secondary">Answer: </Typography.Text>
                  {describeAnswer(q, q.answer)}
                </div>
                {q.type !== "SHORT_ANSWER" ? (
                  <div className="text-sm">
                    <Typography.Text type="secondary">Correct: </Typography.Text>
                    {q.correctOptionIds
                      .map((id) => q.options.find((o) => o.id === id)?.text ?? id)
                      .join(", ")}
                  </div>
                ) : q.acceptedAnswers.length ? (
                  <div className="text-sm">
                    <Typography.Text type="secondary">Accepted: </Typography.Text>
                    {q.acceptedAnswers.join(" / ")}
                  </div>
                ) : null}
                {editable ? (
                  <Input.TextArea
                    className="mt-2"
                    autoSize={{ minRows: 1, maxRows: 4 }}
                    placeholder="Feedback for the student (optional)"
                    maxLength={1000}
                    value={current?.feedback ?? q.feedback ?? ""}
                    onChange={(e) =>
                      setDraft((d) => ({
                        ...d,
                        [q.id]: {
                          awardedPoints:
                            d[q.id]?.awardedPoints ?? q.awardedPoints ?? undefined,
                          feedback: e.target.value,
                        },
                      }))
                    }
                  />
                ) : q.feedback ? (
                  <Typography.Paragraph type="secondary" className="!mb-0 mt-2">
                    Feedback: {q.feedback}
                  </Typography.Paragraph>
                ) : null}
              </Card>
            );
          })}

          <Card size="small" title="Activity log">
            {detail.events.length ? (
              <Timeline
                items={detail.events.map((e) => ({
                  color:
                    e.type === "FOCUS_LOST" ||
                    e.type === "SEB_CHECK_FAILED" ||
                    e.type === "FULLSCREEN_EXIT" ||
                    e.type === "LATE_ANSWER_REJECTED"
                      ? "red"
                      : "gray",
                  children: (
                    <span>
                      <Typography.Text code>{e.type}</Typography.Text>{" "}
                      <Typography.Text type="secondary">
                        {dayjs(e.createdAt).format("HH:mm:ss")}
                        {e.ipAddress ? ` · ${e.ipAddress}` : ""}
                      </Typography.Text>
                    </span>
                  ),
                }))}
              />
            ) : (
              <Typography.Text type="secondary">No events.</Typography.Text>
            )}
          </Card>
        </div>
      )}
    </Drawer>
  );
}

function ExtendTimeButton({
  examId,
  attemptId,
}: {
  examId: string;
  attemptId: string;
}) {
  const { message } = App.useApp();
  const extend = useExtendAttempt();
  const [open, setOpen] = useState(false);
  const [minutes, setMinutes] = useState(10);
  const [reason, setReason] = useState("");

  return (
    <Popover
      open={open}
      onOpenChange={setOpen}
      trigger="click"
      title="Give this student more time"
      content={
        <Space direction="vertical" style={{ width: 220 }}>
          <InputNumber
            min={1}
            max={240}
            value={minutes}
            onChange={(v) => setMinutes(Number(v ?? 1))}
            addonAfter="minutes"
            className="!w-full"
          />
          <Input
            placeholder="Reason (e.g. power cut)"
            maxLength={255}
            value={reason}
            onChange={(e) => setReason(e.target.value)}
          />
          <Button
            type="primary"
            size="small"
            loading={extend.isPending}
            onClick={async () => {
              try {
                const res = await extend.mutateAsync({
                  examId,
                  attemptId,
                  minutes,
                  reason: reason || undefined,
                });
                message.success(
                  `New deadline ${dayjs(res.deadlineAt).format("HH:mm:ss")}`,
                );
                setOpen(false);
              } catch (e) {
                message.error(getApiErrorMessage(e, "Could not extend time."));
              }
            }}
          >
            Extend
          </Button>
        </Space>
      }
    >
      <Button size="small" onClick={(e) => e.stopPropagation()}>
        Extend time
      </Button>
    </Popover>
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
  const attempts = useMemo(
    () => attemptsQuery.data?.attempts ?? [],
    [attemptsQuery.data],
  );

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
      average: avg === null ? "—" : Math.round(avg * 100) / 100,
    };
  }, [attempts]);

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <Typography.Text type="secondary">
          {examClosed
            ? "The exam is closed. Send the scores so they count in results and report cards."
            : "Scores can be sent to the gradebook once the exam closes."}
        </Typography.Text>
        <Tooltip
          title={examClosed ? undefined : "Close the exam (or wait for it to close) first"}
        >
          <Button
            type="primary"
            disabled={!examClosed}
            onClick={() => setPushOpen(true)}
          >
            Send scores to gradebook
          </Button>
        </Tooltip>
      </div>
      <Space size="large" wrap>
        <Statistic title="In progress" value={stats.inProgress} />
        <Statistic title="Submitted" value={stats.submitted} />
        <Statistic title="Needs marking" value={stats.needsMarking} />
        <Statistic
          title="Average score"
          value={stats.average}
          suffix={attemptsQuery.data ? `/ ${attemptsQuery.data.exam.totalPoints}` : undefined}
        />
      </Space>
      <Table<AttemptSummary>
        rowKey="id"
        size="middle"
        loading={attemptsQuery.isPending}
        dataSource={attempts}
        scroll={{ x: "max-content" }}
        locale={{ emptyText: <Empty description="No one has started yet" /> }}
        onRow={(row) => ({
          onClick: () => setOpenAttemptId(row.id),
          style: { cursor: "pointer" },
        })}
        columns={[
          {
            title: "Student",
            key: "student",
            render: (_, a) => (
              <div>
                <div className="font-medium">{studentName(a.student)}</div>
                <Typography.Text type="secondary" className="text-xs">
                  {a.student.admissionNumber}
                </Typography.Text>
              </div>
            ),
          },
          { title: "#", dataIndex: "attemptNumber", width: 50 },
          {
            title: "Status",
            dataIndex: "status",
            render: (s: string, a) => (
              <Space size={4}>
                <Tag color={ATTEMPT_STATUS[s]?.color}>
                  {ATTEMPT_STATUS[s]?.label ?? s}
                </Tag>
                {a.gradingStatus === "NEEDS_MANUAL" ? (
                  <Tag color="gold">Needs marking</Tag>
                ) : null}
              </Space>
            ),
          },
          {
            title: "Browser",
            dataIndex: "startedInSeb",
            render: (inSeb?: boolean) =>
              inSeb ? <Tag color="geekblue">SEB</Tag> : <Tag>Browser</Tag>,
          },
          {
            title: "Score",
            key: "score",
            render: (_, a) =>
              a.score === null ? "—" : `${a.score} / ${a.maxScore}`,
          },
          {
            title: "Started",
            dataIndex: "startedAt",
            render: (v: string) => dayjs(v).format("MMM D, HH:mm"),
          },
          {
            title: "Submitted",
            dataIndex: "submittedAt",
            render: (v: string | null) => (v ? dayjs(v).format("HH:mm") : "—"),
          },
          {
            title: "",
            key: "actions",
            render: (_, a) =>
              a.status === "IN_PROGRESS" ? (
                <span onClick={(e) => e.stopPropagation()}>
                  <ExtendTimeButton examId={examId} attemptId={a.id} />
                </span>
              ) : null,
          },
          {
            title: "Flags",
            dataIndex: "flaggedEvents",
            render: (n?: number) =>
              n ? (
                <Tooltip title="Left the exam window, exited fullscreen or sent answers late">
                  <Tag color="red" icon={<WarningOutlined />}>
                    {n}
                  </Tag>
                </Tooltip>
              ) : (
                "—"
              ),
          },
        ]}
      />
      <AttemptDrawer
        examId={examId}
        attemptId={openAttemptId}
        onClose={() => setOpenAttemptId(null)}
      />
      {exam ? (
        <PushScoresModal
          exam={exam}
          open={pushOpen}
          onClose={() => setPushOpen(false)}
        />
      ) : null}
    </div>
  );
}
