"use client";

import { DashboardPageHeader } from "@/components/dashboard/page-header";
import {
  childDisplayName,
  ParentChildPicker,
  useSelectedChild,
} from "@/components/dashboard/parent/parent-child-picker";
import { PERMISSIONS } from "@/lib/constants";
import { parentOverviewQueryOptions } from "@/store/serverstate/server/parent-portal/queries";
import { getSessionUser } from "@/store/uistate/user-session";
import {
  BellOutlined,
  CalendarOutlined,
  FileTextOutlined,
  TeamOutlined,
} from "@ant-design/icons";
import { useQuery } from "@tanstack/react-query";
import { Badge, Card, Col, Empty, Row, Statistic, Typography } from "antd";
import dayjs from "dayjs";
import Link from "next/link";
import { startTransition, useEffect, useState } from "react";

export function ParentHomeWorkspace() {
  const { children, selectedChild, selectedChildId, selectChild } =
    useSelectedChild();
  const [canViewAttendance, setCanViewAttendance] = useState(false);
  const [canViewReportCards, setCanViewReportCards] = useState(false);

  const overviewQuery = useQuery(
    parentOverviewQueryOptions(selectedChildId),
  );
  const overview = overviewQuery.data;

  useEffect(() => {
    const user = getSessionUser();
    startTransition(() => {
      setCanViewAttendance(
        Boolean(user?.permissions?.includes(PERMISSIONS.VIEW_CHILD_ATTENDANCE)),
      );
      setCanViewReportCards(
        Boolean(
          user?.permissions?.includes(PERMISSIONS.VIEW_CHILD_REPORT_CARDS),
        ),
      );
    });
  }, []);

  const sectionLabel = overview?.currentEnrollment?.section
    ? [
        overview.currentEnrollment.section.classLevel?.name,
        overview.currentEnrollment.section.name,
      ]
        .filter(Boolean)
        .join(" · ")
    : null;

  return (
    <div>
      <DashboardPageHeader
        icon={<TeamOutlined />}
        title="My children"
        description="Quick snapshot of attendance alerts, recent attendance, and report cards."
        extra={
          <ParentChildPicker
            value={selectedChildId}
            onChange={selectChild}
          />
        }
      />

      {children.length === 0 ? (
        <Card>
          <Empty description="No children linked to your account yet. Contact the school office if this looks wrong." />
        </Card>
      ) : (
        <>
          <Card className="mb-4 border-teal-200/70 bg-white/90">
            <Typography.Title level={4} style={{ marginTop: 0 }}>
              {childDisplayName(selectedChild)}
            </Typography.Title>
            <Typography.Text type="secondary">
              {selectedChild?.admissionNumber
                ? `Admission #${selectedChild.admissionNumber}`
                : "Select a child to continue"}
              {sectionLabel ? ` · ${sectionLabel}` : ""}
            </Typography.Text>
          </Card>

          <Row gutter={[16, 16]} className="mb-4">
            {canViewAttendance ? (
              <Col xs={24} sm={8}>
                <Card loading={overviewQuery.isPending}>
                  <Statistic
                    title="Unread absence alerts"
                    value={overview?.unreadAlertCount ?? 0}
                    prefix={<BellOutlined className="text-orange-500" />}
                  />
                  {(overview?.unreadAlertCount ?? 0) > 0 ? (
                    <Link
                      href="/dashboard/parent/alerts"
                      className="mt-2 inline-block text-teal-700"
                    >
                      View alerts
                    </Link>
                  ) : null}
                </Card>
              </Col>
            ) : null}
            {canViewAttendance ? (
              <Col xs={24} sm={8}>
                <Card loading={overviewQuery.isPending}>
                  <Statistic
                    title="Present (last 30 days)"
                    value={overview?.monthAttendance?.totals.PRESENT ?? 0}
                    prefix={<CalendarOutlined className="text-teal-600" />}
                  />
                  <Typography.Text type="secondary" className="text-xs">
                    Absent: {overview?.monthAttendance?.totals.ABSENT ?? 0}
                  </Typography.Text>
                </Card>
              </Col>
            ) : null}
            {canViewReportCards ? (
              <Col xs={24} sm={8}>
                <Card loading={overviewQuery.isPending}>
                  <Statistic
                    title="Latest report average"
                    value={
                      overview?.latestReportCard?.averageScore
                        ? Number(overview.latestReportCard.averageScore)
                        : "—"
                    }
                    prefix={<FileTextOutlined className="text-teal-600" />}
                  />
                  {overview?.latestReportCard ? (
                    <Typography.Text type="secondary" className="text-xs">
                      {[
                        overview.latestReportCard.academicYear?.name,
                        overview.latestReportCard.academicTerm?.name,
                      ]
                        .filter(Boolean)
                        .join(" · ")}{" "}
                      ·{" "}
                      {dayjs(overview.latestReportCard.publishedAt).format(
                        "MMM D, YYYY",
                      )}
                    </Typography.Text>
                  ) : (
                    <Typography.Text type="secondary" className="text-xs">
                      No published report yet
                    </Typography.Text>
                  )}
                </Card>
              </Col>
            ) : null}
          </Row>

          <Row gutter={[16, 16]}>
            {canViewAttendance ? (
              <Col xs={24} md={8}>
                <Link href="/dashboard/parent/alerts">
                  <Card
                    hoverable
                    className="h-full border-teal-200/70"
                    title={
                      <span>
                        <BellOutlined className="mr-2 text-orange-500" />
                        Alerts
                        {(overview?.unreadAlertCount ?? 0) > 0 ? (
                          <Badge
                            count={overview?.unreadAlertCount}
                            className="ml-2"
                          />
                        ) : null}
                      </span>
                    }
                  >
                    See when your child was marked absent at school.
                  </Card>
                </Link>
              </Col>
            ) : null}
            {canViewAttendance ? (
              <Col xs={24} md={8}>
                <Link href="/dashboard/parent/attendance">
                  <Card
                    hoverable
                    className="h-full border-teal-200/70"
                    title={
                      <span>
                        <CalendarOutlined className="mr-2 text-teal-600" />
                        Attendance
                      </span>
                    }
                  >
                    See daily attendance records and summary totals.
                  </Card>
                </Link>
              </Col>
            ) : null}
            {canViewReportCards ? (
              <Col xs={24} md={8}>
                <Link href="/dashboard/parent/report-cards">
                  <Card
                    hoverable
                    className="h-full border-teal-200/70"
                    title={
                      <span>
                        <FileTextOutlined className="mr-2 text-teal-600" />
                        Report cards
                      </span>
                    }
                  >
                    Open published report cards and print or save as PDF.
                  </Card>
                </Link>
              </Col>
            ) : null}
          </Row>
        </>
      )}
    </div>
  );
}
