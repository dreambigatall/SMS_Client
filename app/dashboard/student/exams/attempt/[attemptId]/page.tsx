"use client";

import { ExamResultView } from "@/components/dashboard/student/exam-result-view";
import { ExamRunner } from "@/components/dashboard/student/exam-runner";
import { getApiErrorCode, getApiErrorMessage } from "@/lib/api-error";
import { SebLaunchModal } from "@/components/dashboard/student/seb-launch-modal";
import {
  onlineExamKeys,
  studentAttemptQueryOptions,
} from "@/store/serverstate/server/online-exams/queries";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { Button, Result, Skeleton } from "antd";
import Link from "next/link";
import { useParams } from "next/navigation";
import { useCallback, useState } from "react";

export default function StudentAttemptPage() {
  const { attemptId } = useParams<{ attemptId: string }>();
  const qc = useQueryClient();
  const attemptQuery = useQuery(studentAttemptQueryOptions(attemptId));
  const [finished, setFinished] = useState(false);
  const [sebOpen, setSebOpen] = useState(false);

  const onFinished = useCallback(() => {
    setFinished(true);
    void qc.invalidateQueries({ queryKey: onlineExamKeys.student });
  }, [qc]);

  if (attemptQuery.isPending) return <Skeleton active />;
  if (attemptQuery.isError) {
    if (getApiErrorCode(attemptQuery.error) === "SEB_REQUIRED") {
      const details = (
        attemptQuery.error as {
          response?: { data?: { error?: { details?: { examId?: string } } } };
        }
      ).response?.data?.error?.details;
      return (
        <>
          <Result
            status="403"
            title="Open this exam in Safe Exam Browser"
            subTitle="Your exam is still running. Continue it in Safe Exam Browser; your saved answers are waiting there."
            extra={
              details?.examId ? (
                <Button type="primary" onClick={() => setSebOpen(true)}>
                  Continue in Safe Exam Browser
                </Button>
              ) : (
                <Link href="/dashboard/student/exams">
                  <Button>Back to my exams</Button>
                </Link>
              )
            }
          />
          <SebLaunchModal
            exam={
              sebOpen && details?.examId
                ? { id: details.examId, title: "Continue your exam" }
                : null
            }
            onClose={() => setSebOpen(false)}
          />
        </>
      );
    }
    return (
      <Result
        status="warning"
        title="Could not open this exam"
        subTitle={getApiErrorMessage(attemptQuery.error, "Please try again.")}
        extra={
          <Link href="/dashboard/student/exams">
            <Button>Back to my exams</Button>
          </Link>
        }
      />
    );
  }

  const view = attemptQuery.data;
  if (finished || view.attempt.status !== "IN_PROGRESS") {
    return <ExamResultView attemptId={attemptId} />;
  }
  return <ExamRunner view={view} onFinished={onFinished} />;
}
