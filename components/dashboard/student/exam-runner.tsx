"use client";

import { getApiErrorCode, getApiErrorMessage } from "@/lib/api-error";
import {
  fetchAttemptStatus,
  reportAttemptEvent,
  saveAttemptAnswer,
  useSubmitAttempt,
} from "@/store/serverstate/server/online-exams/mutation";
import type {
  AnswerValue,
  StudentAttemptQuestion,
  StudentAttemptView,
} from "@/store/serverstate/server/online-exams/types";
import {
  CheckCircleFilled,
  ClockCircleOutlined,
  CloudSyncOutlined,
  LeftOutlined,
  RightOutlined,
  WarningOutlined,
} from "@ant-design/icons";
import {
  Alert,
  App,
  Button,
  Card,
  Checkbox,
  Input,
  Modal,
  Radio,
  Space,
  Tag,
  Typography,
} from "antd";
import { useCallback, useEffect, useRef, useState } from "react";

type SaveState = "saving" | "saved" | "error";

const FINISHED_CODES = new Set([
  "ATTEMPT_DEADLINE_PASSED",
  "ATTEMPT_NOT_IN_PROGRESS",
]);

function isAnswered(q: StudentAttemptQuestion, a: AnswerValue | undefined) {
  if (!a) return false;
  if (q.type === "SHORT_ANSWER") return Boolean(a.text?.trim());
  if (q.type === "MULTIPLE_CHOICE") return Boolean(a.optionIds?.length);
  return Boolean(a.optionId);
}

function formatRemaining(ms: number) {
  const total = Math.max(0, Math.floor(ms / 1000));
  const h = Math.floor(total / 3600);
  const m = Math.floor((total % 3600) / 60);
  const s = total % 60;
  const pad = (n: number) => String(n).padStart(2, "0");
  return h ? `${h}:${pad(m)}:${pad(s)}` : `${pad(m)}:${pad(s)}`;
}

/**
 * Runs one in-progress attempt. The server is the source of truth for time:
 * the countdown is derived from the server clock offset, and the server
 * rejects answers after the deadline regardless of what this page shows.
 */
export function ExamRunner({
  view,
  onFinished,
}: {
  view: StudentAttemptView;
  onFinished: () => void;
}) {
  const { message } = App.useApp();
  const attemptId = view.attempt.id;
  const questions = view.questions;
  const submitAttempt = useSubmitAttempt();
  // mutateAsync is stable across renders; the mutation object is not.
  const submitAsync = submitAttempt.mutateAsync;

  const [answers, setAnswers] = useState<Record<string, AnswerValue>>(
    view.answers ?? {},
  );
  const [saveState, setSaveState] = useState<Record<string, SaveState>>({});
  const [index, setIndex] = useState(0);
  const [confirmOpen, setConfirmOpen] = useState(false);
  const [online, setOnline] = useState(true);

  // Server clock offset, measured once when the attempt was loaded.
  const [clockOffset] = useState(
    () => new Date(view.attempt.serverTime).getTime() - Date.now(),
  );
  // A teacher can extend the deadline mid-exam; the poll below picks it up.
  const [deadline, setDeadline] = useState(() =>
    new Date(view.attempt.deadlineAt).getTime(),
  );
  const deadlineRef = useRef(deadline);
  const [remaining, setRemaining] = useState(
    () => deadline - (Date.now() + clockOffset),
  );

  const timers = useRef<Record<string, ReturnType<typeof setTimeout>>>({});
  const pending = useRef<Record<string, AnswerValue>>({});
  const finishing = useRef(false);

  const finish = useCallback(
    async (reason: "manual" | "timeout") => {
      if (finishing.current) return;
      finishing.current = true;
      // Flush anything still queued before submitting.
      Object.values(timers.current).forEach(clearTimeout);
      await Promise.allSettled(
        Object.entries(pending.current).map(([qid, a]) =>
          saveAttemptAnswer(attemptId, qid, a),
        ),
      );
      pending.current = {};
      try {
        await submitAsync(attemptId);
        message.success(
          reason === "timeout"
            ? "Time is up — your exam was submitted."
            : "Exam submitted.",
        );
      } catch (e) {
        if (!FINISHED_CODES.has(getApiErrorCode(e) ?? "")) {
          finishing.current = false;
          message.error(getApiErrorMessage(e, "Could not submit. Try again."));
          return;
        }
      }
      onFinished();
    },
    [attemptId, message, onFinished, submitAsync],
  );

  const flushOne = useCallback(
    async (questionId: string) => {
      const answer = pending.current[questionId];
      if (!answer) return;
      setSaveState((s) => ({ ...s, [questionId]: "saving" }));
      try {
        await saveAttemptAnswer(attemptId, questionId, answer);
        if (pending.current[questionId] === answer) {
          delete pending.current[questionId];
        }
        setSaveState((s) => ({ ...s, [questionId]: "saved" }));
      } catch (e) {
        if (FINISHED_CODES.has(getApiErrorCode(e) ?? "")) {
          message.warning("Time is up — your exam was submitted.");
          finishing.current = true;
          onFinished();
          return;
        }
        // Keep it queued; it is retried when the connection returns.
        setSaveState((s) => ({ ...s, [questionId]: "error" }));
      }
    },
    [attemptId, message, onFinished],
  );

  const setAnswer = (questionId: string, answer: AnswerValue, debounceMs = 0) => {
    setAnswers((a) => ({ ...a, [questionId]: answer }));
    pending.current[questionId] = answer;
    clearTimeout(timers.current[questionId]);
    timers.current[questionId] = setTimeout(
      () => void flushOne(questionId),
      debounceMs,
    );
  };

  // Every 30 s: pick up time extensions and notice if the exam was closed.
  useEffect(() => {
    const poll = setInterval(async () => {
      if (finishing.current) return;
      try {
        const status = await fetchAttemptStatus(attemptId);
        if (status.status !== "IN_PROGRESS") {
          finishing.current = true;
          message.info("Your exam has been submitted.");
          onFinished();
          return;
        }
        const next = new Date(status.deadlineAt).getTime();
        const current = deadlineRef.current;
        if (next > current + 1000) {
          message.success(
            `Your teacher gave you ${Math.round((next - current) / 60_000)} more minute(s).`,
          );
        }
        deadlineRef.current = next;
        setDeadline(next);
      } catch {
        // Offline: the local countdown keeps running; the server decides.
      }
    }, 30_000);
    return () => clearInterval(poll);
  }, [attemptId, message, onFinished]);

  // Countdown and auto-submit.
  useEffect(() => {
    const tick = setInterval(() => {
      const left = deadline - (Date.now() + clockOffset);
      setRemaining(left);
      if (left <= 0) void finish("timeout");
    }, 500);
    return () => clearInterval(tick);
  }, [clockOffset, deadline, finish]);

  // Focus / visibility / connectivity reporting.
  useEffect(() => {
    const onVisibility = () => {
      void reportAttemptEvent(
        attemptId,
        document.visibilityState === "hidden" ? "FOCUS_LOST" : "FOCUS_RETURNED",
      );
    };
    const onOnline = () => {
      setOnline(true);
      void reportAttemptEvent(attemptId, "RECONNECTED");
      Object.keys(pending.current).forEach((qid) => void flushOne(qid));
    };
    const onOffline = () => setOnline(false);
    const onBeforeUnload = (e: BeforeUnloadEvent) => {
      if (finishing.current) return;
      e.preventDefault();
    };
    document.addEventListener("visibilitychange", onVisibility);
    window.addEventListener("online", onOnline);
    window.addEventListener("offline", onOffline);
    window.addEventListener("beforeunload", onBeforeUnload);
    return () => {
      document.removeEventListener("visibilitychange", onVisibility);
      window.removeEventListener("online", onOnline);
      window.removeEventListener("offline", onOffline);
      window.removeEventListener("beforeunload", onBeforeUnload);
    };
  }, [attemptId, flushOne]);

  // Block copy/paste in the exam area (reported at most every 10 seconds).
  const lastCopyReport = useRef(0);
  const blockClipboard = (e: React.ClipboardEvent) => {
    e.preventDefault();
    if (Date.now() - lastCopyReport.current > 10_000) {
      lastCopyReport.current = Date.now();
      void reportAttemptEvent(attemptId, "COPY_PASTE_BLOCKED", { kind: e.type });
    }
  };

  const question = questions[index];
  const answeredCount = questions.filter((q) => isAnswered(q, answers[q.id]))
    .length;
  const unsavedCount = Object.values(saveState).filter((s) => s === "error")
    .length;
  const lowTime = remaining < 5 * 60_000;

  if (!question) {
    return <Alert type="warning" message="This exam has no questions." />;
  }

  const current = answers[question.id];

  return (
    <div
      className="mx-auto max-w-4xl select-none"
      onCopy={blockClipboard}
      onCut={blockClipboard}
      onPaste={blockClipboard}
    >
      <Card size="small" className="sticky top-2 z-10 mb-4 shadow-md">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <Typography.Text strong>{view.exam.title}</Typography.Text>
            <div className="text-xs text-neutral-500">
              {answeredCount} of {questions.length} answered
            </div>
          </div>
          <Space>
            {!online ? (
              <Tag color="red" icon={<WarningOutlined />}>
                Offline — answers will sync
              </Tag>
            ) : unsavedCount ? (
              <Tag color="orange" icon={<CloudSyncOutlined />}>
                {unsavedCount} not saved yet
              </Tag>
            ) : (
              <Tag color="green" icon={<CheckCircleFilled />}>
                Saved
              </Tag>
            )}
            <Tag
              color={lowTime ? "red" : "blue"}
              icon={<ClockCircleOutlined />}
              className="!text-base !px-3 !py-1 font-mono"
            >
              {formatRemaining(remaining)}
            </Tag>
            <Button
              type="primary"
              loading={submitAttempt.isPending}
              onClick={() => setConfirmOpen(true)}
            >
              Submit
            </Button>
          </Space>
        </div>
      </Card>

      <div className="mb-4 flex flex-wrap gap-2">
        {questions.map((q, i) => {
          const done = isAnswered(q, answers[q.id]);
          return (
            <Button
              key={q.id}
              size="small"
              type={i === index ? "primary" : done ? "default" : "dashed"}
              className={done && i !== index ? "!border-brand-secondary !text-brand" : ""}
              onClick={() => setIndex(i)}
            >
              {q.number}
            </Button>
          );
        })}
      </div>

      <Card
        title={`Question ${question.number} of ${questions.length}`}
        extra={<Tag>{question.points} pts</Tag>}
      >
        <Typography.Paragraph className="whitespace-pre-wrap text-base">
          {question.prompt}
        </Typography.Paragraph>

        {question.type === "SINGLE_CHOICE" || question.type === "TRUE_FALSE" ? (
          <Radio.Group
            value={current?.optionId}
            onChange={(e) => setAnswer(question.id, { optionId: e.target.value })}
          >
            <Space direction="vertical">
              {question.options.map((o) => (
                <Radio key={o.id} value={o.id} className="text-base">
                  {o.text}
                </Radio>
              ))}
            </Space>
          </Radio.Group>
        ) : null}

        {question.type === "MULTIPLE_CHOICE" ? (
          <>
            <Typography.Text type="secondary" className="mb-2 block text-xs">
              Select all that apply.
            </Typography.Text>
            <Checkbox.Group
              value={current?.optionIds ?? []}
              onChange={(values) =>
                setAnswer(question.id, { optionIds: values as string[] })
              }
            >
              <Space direction="vertical">
                {question.options.map((o) => (
                  <Checkbox key={o.id} value={o.id} className="text-base">
                    {o.text}
                  </Checkbox>
                ))}
              </Space>
            </Checkbox.Group>
          </>
        ) : null}

        {question.type === "SHORT_ANSWER" ? (
          <Input.TextArea
            className="select-text"
            autoSize={{ minRows: 3, maxRows: 12 }}
            maxLength={2000}
            showCount
            value={current?.text ?? ""}
            onChange={(e) =>
              setAnswer(question.id, { text: e.target.value }, 800)
            }
            placeholder="Type your answer"
          />
        ) : null}

        {saveState[question.id] === "error" ? (
          <Alert
            className="mt-3"
            type="warning"
            showIcon
            message="This answer hasn't reached the server yet. It will retry automatically."
            action={
              <Button size="small" onClick={() => void flushOne(question.id)}>
                Retry now
              </Button>
            }
          />
        ) : null}

        <div className="mt-6 flex justify-between">
          <Button
            icon={<LeftOutlined />}
            disabled={index === 0}
            onClick={() => setIndex((i) => i - 1)}
          >
            Previous
          </Button>
          {index < questions.length - 1 ? (
            <Button type="primary" ghost onClick={() => setIndex((i) => i + 1)}>
              Next <RightOutlined />
            </Button>
          ) : (
            <Button type="primary" onClick={() => setConfirmOpen(true)}>
              Review & submit
            </Button>
          )}
        </div>
      </Card>

      <Modal
        open={confirmOpen}
        title="Submit your exam?"
        okText="Submit"
        okButtonProps={{ loading: submitAttempt.isPending }}
        onCancel={() => setConfirmOpen(false)}
        onOk={async () => {
          setConfirmOpen(false);
          await finish("manual");
        }}
      >
        <Typography.Paragraph>
          You answered {answeredCount} of {questions.length} questions.
          {answeredCount < questions.length
            ? " Unanswered questions score zero."
            : ""}
        </Typography.Paragraph>
        <Typography.Text type="secondary">
          You can&apos;t change your answers after submitting.
        </Typography.Text>
      </Modal>
    </div>
  );
}
