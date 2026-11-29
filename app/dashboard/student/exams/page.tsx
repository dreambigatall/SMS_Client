"use client";

import { DashboardPageHeader } from "@/components/dashboard/page-header";
import { StudentExamList } from "@/components/dashboard/student/student-exam-list";
import { FormOutlined } from "@ant-design/icons";

export default function StudentExamsPage() {
  return (
    <div>
      <DashboardPageHeader
        icon={<FormOutlined />}
        title="My exams"
        description="Online exams assigned to your class."
      />
      <StudentExamList />
    </div>
  );
}
