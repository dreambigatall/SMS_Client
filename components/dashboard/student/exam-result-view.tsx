"use client";

import { studentAttemptResultQueryOptions } from "@/store/serverstate/server/online-exams/queries";
import type { StudentAttemptResult } from "@/store/serverstate/server/online-exams/types";
import {
  CheckCircleTwoTone,
  CloseCircleTwoTone,
  ExclamationCircleOutlined,
} from "@ant-design/icons";
import { useQuery } from "@tanstack/react-query";
import { Button, Card, Progress, Result, Skeleton, Tag, Typography } from "antd";
import dayjs from "dayjs";
import Link from "next/link";

type ResultQuestion = NonNullable<StudentAttemptResult["questions"]>[number];

function chosenText(q: ResultQuestion) {
  if (!q.answer) return "No answer";
  if (q.type === "SHORT_ANSWER") return q.answer.text?.trim() || "Blank";
  const ids = q.answer.optionIds ?? (q.answer.optionId ? [q.answer.optionId] : []);
  if (!ids.length) return "No answer";
  return ids.map((id) => q.options.find((o) => o.id === id)?.text ?? id).join(", ");
}

export function ExamResultView({
  attemptId,
  exit,
}: {
  attemptId: string;
  /** Where the main button goes; inside SEB this is the quit page. */
  exit?: { href: string; label: string };
}) {
  const resultQuery = useQuery(studentAttemptResultQueryOptions(attemptId));
  const result = resultQuery.data;

  if (resultQuery.isPending) return <Skeleton active />;
  if (!result) return <Result status="warning" title="Result not available" />;

  const back = (
    <Link href={exit?.href ?? "/dashboard/student/exams"}>
      <Button type="primary">{exit?.label ?? "Back to my exams"}</Button>
    </Link>
  );

  if (!result.resultsVisible) {
    return (
      <Result
        status="success"
        title="Exam submitted"
        subTitle={
          <>
            {result.exam.title} · submitted{" "}
            {result.submittedAt
              ? dayjs(result.submittedAt).format("MMM D, HH:mm")
              : ""}
            <br />
            {result.resultsVisibility === "AFTER_CLOSE"
              ? "Your result will appear here after the exam closes."
              : "Your teacher will share results separately."}
          </>
        }
        extra={back}
      />
    );
  }

  const score = result.score ?? 0;
  const max = result.maxScore ?? 0;
  const percent = max ? Math.round((score / max) * 100) : 0;

  return (
    <div className="mx-auto max-w-4xl space-y-4">
      <Card>
        <div className="flex flex-wrap items-center gap-6">
          <Progress type="circle" percent={percent} size={96} />
          <div>
            <Typography.Title level={4} className="!mb-1">
              {result.exam.title}
            </Typography.Title>
            <Typography.Text className="text-lg">
              {score} / {max} points
            </Typography.Text>
            {result.gradingStatus === "NEEDS_MANUAL" ? (
              <div>
                <Tag color="gold">
                  Some answers are still being marked by your teacher
                </Tag>
              </div>
            ) : null}
            {result.status === "AUTO_SUBMITTED" ? (
              <div>
                <Tag color="orange">Submitted automatically when time ran out</Tag>
              </div>
            ) : null}
          </div>
          <div className="ml-auto">{back}</div>
        </div>
      </Card>

      {!result.answerKeyVisible ? (
        <Typography.Text type="secondary">
          Correct answers will be shown after the exam closes.
        </Typography.Text>
      ) : null}

      {(result.questions ?? []).map((q) => (
        <Card
          key={q.id}
          size="small"
          title={
            <span className="flex items-center gap-2">
              {q.isCorrect === true ? (
                <CheckCircleTwoTone twoToneColor="#16a34a" />
              ) : q.isCorrect === false ? (
                <CloseCircleTwoTone twoToneColor="#dc2626" />
              ) : (
                <ExclamationCircleOutlined className="text-amber-600" />
              )}
              Question {q.number}
            </span>
          }
          extra={
            <Tag>
              {q.awardedPoints} / {q.points}
            </Tag>
          }
        >
          <Typography.Paragraph className="whitespace-pre-wrap">
            {q.prompt}
          </Typography.Paragraph>
          <div className="text-sm">
            <Typography.Text type="secondary">Your answer: </Typography.Text>
            {chosenText(q)}
          </div>
          {result.answerKeyVisible && q.type !== "SHORT_ANSWER" ? (
            <div className="text-sm">
              <Typography.Text type="secondary">Correct answer: </Typography.Text>
              {(q.correctOptionIds ?? [])
                .map((id) => q.options.find((o) => o.id === id)?.text ?? id)
                .join(", ")}
            </div>
          ) : null}
          {result.answerKeyVisible &&
          q.type === "SHORT_ANSWER" &&
          q.acceptedAnswers?.length ? (
            <div className="text-sm">
              <Typography.Text type="secondary">Accepted: </Typography.Text>
              {q.acceptedAnswers.join(" / ")}
            </div>
          ) : null}
          {q.feedback ? (
            <Typography.Paragraph className="!mb-0 mt-2" type="secondary">
              Teacher feedback: {q.feedback}
            </Typography.Paragraph>
          ) : null}
          {q.explanation ? (
            <Typography.Paragraph className="!mb-0 mt-2" type="secondary">
              Explanation: {q.explanation}
            </Typography.Paragraph>
          ) : null}
        </Card>
      ))}
    </div>
  );
}
