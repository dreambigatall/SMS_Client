"use client";

import { DashboardPageHeader } from "@/components/dashboard/page-header";
import { StudentExamList } from "@/components/dashboard/student/student-exam-list";
import {
  formatSection,
  studentPortalMeQueryOptions,
} from "@/store/serverstate/server/student-portal/queries";
import { getSessionUser } from "@/store/uistate/user-session";
import { DashboardOutlined } from "@ant-design/icons";
import { useQuery } from "@tanstack/react-query";
import { Button, Card, Col, Descriptions, Row, Skeleton } from "antd";
import Link from "next/link";

export default function StudentHomePage() {
  const meQuery = useQuery(studentPortalMeQueryOptions());
  const me = meQuery.data;
  const firstName = me?.student.firstName ?? getSessionUser()?.firstName;

  return (
    <div>
      <DashboardPageHeader
        icon={<DashboardOutlined />}
        title={firstName ? `Hello, ${firstName}` : "My dashboard"}
        description="Your class and upcoming exams."
      />
      <Row gutter={[16, 16]}>
        <Col xs={24} lg={8}>
          <Card title="About me" variant="outlined">
            {meQuery.isPending ? (
              <Skeleton active />
            ) : me ? (
              <Descriptions column={1} size="small">
                <Descriptions.Item label="Name">
                  {me.student.firstName} {me.student.lastName}
                </Descriptions.Item>
                <Descriptions.Item label="Admission no.">
                  {me.student.admissionNumber}
                </Descriptions.Item>
                <Descriptions.Item label="Class">
                  {formatSection(me.currentEnrollment)}
                </Descriptions.Item>
                <Descriptions.Item label="Academic year">
                  {me.currentEnrollment?.academicYear?.name ?? "—"}
                </Descriptions.Item>
              </Descriptions>
            ) : (
              "Your student record could not be loaded."
            )}
          </Card>
        </Col>
        <Col xs={24} lg={16}>
          <Card
            title="Exams"
            variant="outlined"
            extra={
              <Link href="/dashboard/student/exams">
                <Button type="link">See all</Button>
              </Link>
            }
          >
            <StudentExamList limit={4} />
          </Card>
        </Col>
      </Row>
    </div>
  );
}
