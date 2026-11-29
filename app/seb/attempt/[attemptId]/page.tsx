"use client";

import { ExamResultView } from "@/components/dashboard/student/exam-result-view";
import { ExamRunner } from "@/components/dashboard/student/exam-runner";
import { getApiErrorMessage } from "@/lib/api-error";
import {
  onlineExamKeys,
  studentAttemptQueryOptions,
} from "@/store/serverstate/server/online-exams/queries";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { Button, Result, Skeleton } from "antd";
import Link from "next/link";
import { useParams } from "next/navigation";
import { useCallback, useState } from "react";

const EXIT = { href: "/seb/finished", label: "Finish and exit Safe Exam Browser" };

export default function SebAttemptPage() {
  const { attemptId } = useParams<{ attemptId: string }>();
  const qc = useQueryClient();
  const attemptQuery = useQuery(studentAttemptQueryOptions(attemptId));
  const [finished, setFinished] = useState(false);

  const onFinished = useCallback(() => {
    setFinished(true);
    void qc.invalidateQueries({ queryKey: onlineExamKeys.student });
  }, [qc]);

  if (attemptQuery.isPending) return <Skeleton active />;
  if (attemptQuery.isError) {
    return (
      <Result
        status="warning"
        title="Could not open this exam"
        subTitle={getApiErrorMessage(attemptQuery.error, "Please try again.")}
        extra={
          <Link href="/seb/start">
            <Button>Back to exam list</Button>
          </Link>
        }
      />
    );
  }

  const view = attemptQuery.data;
  if (finished || view.attempt.status !== "IN_PROGRESS") {
    return <ExamResultView attemptId={attemptId} exit={EXIT} />;
  }
  return <ExamRunner view={view} onFinished={onFinished} />;
}
