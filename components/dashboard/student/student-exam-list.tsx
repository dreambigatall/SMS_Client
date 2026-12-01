"use client";

import { getApiErrorMessage } from "@/lib/api-error";
import { useStartAttempt } from "@/store/serverstate/server/online-exams/mutation";
import { studentExamsQueryOptions } from "@/store/serverstate/server/online-exams/queries";
import type { StudentExamListItem } from "@/store/serverstate/server/online-exams/types";
import { ClockCircleOutlined, FileDoneOutlined } from "@ant-design/icons";
import { useQuery } from "@tanstack/react-query";
import {
  App,
  Button,
  Card,
  Empty,
  Modal,
  Skeleton,
  Space,
  Tag,
  Typography,
} from "antd";
import dayjs from "dayjs";
import relativeTime from "dayjs/plugin/relativeTime";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { isInSeb } from "@/lib/seb";
import { SebLaunchModal } from "./seb-launch-modal";

dayjs.extend(relativeTime);

const AVAILABILITY: Record<
  StudentExamListItem["availability"],
  { color: string; label: string }
> = {
  UPCOMING: { color: "blue", label: "Upcoming" },
  OPEN: { color: "green", label: "Open now" },
  CLOSED: { color: "default", label: "Closed" },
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

  return (
    <Card
      size="small"
      className={`ds-exam-card ${highlighted ? "ds-exam-card--highlighted" : ""}`}
      title={
        <Space wrap size={[6, 4]}>
          <span className="ds-exam-card__title">{exam.title}</span>
          <Tag color={tag.color}>{tag.label}</Tag>
          {exam.sebRequired ? <Tag color="geekblue">Safe Exam Browser</Tag> : null}
        </Space>
      }
      extra={
        needsSeb && (exam.inProgressAttemptId || exam.canStart) ? (
          <Button type="primary" onClick={() => onNeedsSeb(exam)}>
            {exam.inProgressAttemptId ? "Resume in SEB" : "Start in SEB"}
          </Button>
        ) : exam.inProgressAttemptId ? (
          <Button
            type="primary"
            onClick={() => openAttempt(exam.inProgressAttemptId!)}
          >
            Resume
          </Button>
        ) : exam.canStart ? (
          <Button type="primary" onClick={() => onStart(exam)}>
            {exam.attemptsUsed ? "Try again" : "Start"}
          </Button>
        ) : finished ? (
          <Button onClick={() => openAttempt(last.id)}>
            View result
          </Button>
        ) : null
      }
    >
      <Space direction="vertical" size={2} className="w-full">
        <Typography.Text type="secondary">
          {exam.subject?.name ?? "—"} · {exam.questionCount} questions ·{" "}
          {exam.totalPoints} points
        </Typography.Text>
        <Typography.Text>
          <ClockCircleOutlined /> {exam.durationMinutes} minutes ·{" "}
          {exam.availability === "UPCOMING"
            ? `opens ${dayjs(exam.opensAt).fromNow()} (${dayjs(exam.opensAt).format("MMM D, HH:mm")})`
            : exam.availability === "OPEN"
              ? `closes ${dayjs(exam.closesAt).fromNow()} (${dayjs(exam.closesAt).format("MMM D, HH:mm")})`
              : `closed ${dayjs(exam.closesAt).format("MMM D, HH:mm")}`}
        </Typography.Text>
        <Typography.Text type="secondary">
          Attempts: {exam.attemptsUsed} / {exam.maxAttempts}
          {finished && last.score !== null
            ? ` · Last score ${last.score} / ${last.maxScore}`
            : ""}
          {finished && last.gradingStatus === "NEEDS_MANUAL"
            ? " · waiting for your teacher to finish marking"
            : ""}
        </Typography.Text>
      </Space>
    </Card>
  );
}

export function StudentExamList({
  limit,
  highlightExamId,
}: {
  limit?: number;
  highlightExamId?: string;
}) {
  const { message } = App.useApp();
  const openAttempt = useOpenAttempt();
  const examsQuery = useQuery(studentExamsQueryOptions());
  const startAttempt = useStartAttempt();
  const [confirming, setConfirming] = useState<StudentExamListItem | null>(
    null,
  );
  const [sebExam, setSebExam] = useState<StudentExamListItem | null>(null);

  if (examsQuery.isPending) return <Skeleton active />;
  if (examsQuery.isError) {
    return (
      <Empty
        description={getApiErrorMessage(examsQuery.error, "Could not load exams.")}
      />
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
        image={<FileDoneOutlined className="text-5xl text-neutral-300" />}
        description="No exams assigned to your class yet"
      />
    );
  }

  return (
    <>
      <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
        {shown.map((exam) => (
          <ExamCard
            key={exam.id}
            exam={exam}
            onStart={setConfirming}
            onNeedsSeb={setSebExam}
            highlighted={exam.id === highlightExamId}
          />
        ))}
      </div>
      <SebLaunchModal exam={sebExam} onClose={() => setSebExam(null)} />
      <Modal
        open={Boolean(confirming)}
        title={confirming?.title}
        okText="Start exam"
        okButtonProps={{ loading: startAttempt.isPending }}
        onCancel={() => setConfirming(null)}
        onOk={async () => {
          if (!confirming) return;
          try {
            const view = await startAttempt.mutateAsync(confirming.id);
            setConfirming(null);
            openAttempt(view.attempt.id);
          } catch (e) {
            message.error(getApiErrorMessage(e, "Could not start the exam."));
          }
        }}
      >
        <Space direction="vertical">
          <Typography.Text>
            You will have <b>{confirming?.durationMinutes} minutes</b>. The
            timer starts now and keeps running even if you close the page.
          </Typography.Text>
          <Typography.Text type="secondary">
            Answers save automatically. When time runs out your exam is
            submitted for you. Leaving the exam window is recorded.
          </Typography.Text>
          {confirming?.instructions ? (
            <Typography.Paragraph className="!mb-0 whitespace-pre-wrap rounded bg-neutral-50 p-3">
              {confirming.instructions}
            </Typography.Paragraph>
          ) : null}
        </Space>
      </Modal>
    </>
  );
}
