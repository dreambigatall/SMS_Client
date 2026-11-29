"use client";

import { StudentExamList } from "@/components/dashboard/student/student-exam-list";
import { Typography } from "antd";
import { useSearchParams } from "next/navigation";
import { Suspense } from "react";

function SebStartContent() {
  const examId = useSearchParams().get("exam") ?? undefined;
  return (
    <div className="mx-auto max-w-5xl">
      <Typography.Title level={4}>Your exams</Typography.Title>
      <Typography.Paragraph type="secondary">
        Choose the exam your teacher told you to take.
      </Typography.Paragraph>
      <StudentExamList highlightExamId={examId} />
    </div>
  );
}

export default function SebStartPage() {
  return (
    <Suspense fallback={null}>
      <SebStartContent />
    </Suspense>
  );
}
