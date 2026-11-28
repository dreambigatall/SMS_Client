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

dayjs.extend(relativeTime);

const AVAILABILITY: Record<
  StudentExamListItem["availability"],
  { color: string; label: string }
> = {
  UPCOMING: { color: "blue", label: "Upcoming" },
  OPEN: { color: "green", label: "Open now" },
  CLOSED: { color: "default", label: "Closed" },
};

export function attemptPath(attemptId: string) {
  return `/dashboard/student/exams/attempt/${attemptId}`;
}

function ExamCard({
  exam,
  onStart,
}: {
  exam: StudentExamListItem;
  onStart: (exam: StudentExamListItem) => void;
}) {
  const router = useRouter();
  const tag = AVAILABILITY[exam.availability];
  const last = exam.lastAttempt;
  const finished = last && last.status !== "IN_PROGRESS";

  return (
    <Card
      size="small"
      title={
        <Space>
          <span>{exam.title}</span>
          <Tag color={tag.color}>{tag.label}</Tag>
        </Space>
      }
      extra={
        exam.inProgressAttemptId ? (
          <Button
            type="primary"
            onClick={() => router.push(attemptPath(exam.inProgressAttemptId!))}
          >
            Resume
          </Button>
        ) : exam.canStart ? (
          <Button type="primary" onClick={() => onStart(exam)}>
            {exam.attemptsUsed ? "Try again" : "Start"}
          </Button>
        ) : finished ? (
          <Button onClick={() => router.push(attemptPath(last.id))}>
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

export function StudentExamList({ limit }: { limit?: number }) {
  const { message } = App.useApp();
  const router = useRouter();
  const examsQuery = useQuery(studentExamsQueryOptions());
  const startAttempt = useStartAttempt();
  const [confirming, setConfirming] = useState<StudentExamListItem | null>(
    null,
  );

  if (examsQuery.isPending) return <Skeleton active />;
  if (examsQuery.isError) {
    return (
      <Empty
        description={getApiErrorMessage(examsQuery.error, "Could not load exams.")}
      />
    );
  }

  const exams = [...(examsQuery.data ?? [])].sort((a, b) => {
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
          <ExamCard key={exam.id} exam={exam} onStart={setConfirming} />
        ))}
      </div>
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
            router.push(attemptPath(view.attempt.id));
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
