"use client";

import { OnlineExamEditor } from "@/components/dashboard/online-exams/online-exam-editor";
import { useParams } from "next/navigation";

export default function OnlineExamDetailPage() {
  const { examId } = useParams<{ examId: string }>();
  return <OnlineExamEditor key={examId} examId={examId} />;
}
