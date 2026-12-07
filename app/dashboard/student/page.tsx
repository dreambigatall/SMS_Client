"use client";

import { StudentExamList } from "@/components/dashboard/student/student-exam-list";
import { Descriptions, Notice, PageHeader, Panel, Skeleton } from "@/components/ui";
import {
  formatSection,
  studentPortalMeQueryOptions,
} from "@/store/serverstate/server/student-portal/queries";
import { getSessionUser } from "@/store/uistate/user-session";
import { DashboardOutlined, FormOutlined, IdcardOutlined } from "@ant-design/icons";
import { useQuery } from "@tanstack/react-query";
import Link from "next/link";

export default function StudentHomePage() {
  const meQuery = useQuery(studentPortalMeQueryOptions());
  const me = meQuery.data;
  const firstName = me?.student.firstName ?? getSessionUser()?.firstName;

  return (
    <div>
      <PageHeader
        icon={<DashboardOutlined />}
        title={firstName ? `Hello, ${firstName}` : "My dashboard"}
        description="Your class and upcoming exams."
      />
      <div className="ui-split">
        <Panel title="About me" icon={<IdcardOutlined />}>
          {meQuery.isPending ? (
            <Skeleton active paragraph={{ rows: 3 }} />
          ) : me ? (
            <Descriptions
              column={1}
              size="small"
              items={[
                { key: "name", label: "Name", children: `${me.student.firstName} ${me.student.lastName}` },
                { key: "admission", label: "Admission no.", children: me.student.admissionNumber },
                { key: "class", label: "Class", children: formatSection(me.currentEnrollment) },
                {
                  key: "year",
                  label: "Academic year",
                  children: me.currentEnrollment?.academicYear?.name ?? "—",
                },
              ]}
            />
          ) : (
            <Notice tone="danger">Your student record could not be loaded. Try again later.</Notice>
          )}
        </Panel>
        <Panel
          title="Exams"
          icon={<FormOutlined />}
          actions={
            <Link href="/dashboard/student/exams" className="ui-text-link">
              See all exams
            </Link>
          }
        >
          <StudentExamList limit={4} />
        </Panel>
      </div>
    </div>
  );
}
