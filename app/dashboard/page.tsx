"use client";

import { DashboardPageHeader } from "@/components/dashboard/page-header";
import { PERMISSIONS } from "@/lib/constants";
import type { SessionUser } from "@/lib/session-user";
import { studentsListQueryOptions } from "@/store/serverstate/server/students/queries";
import { usersPendingQueryOptions } from "@/store/serverstate/server/users/queries";
import { getSessionUser } from "@/store/uistate/user-session";
import {
  ClockCircleOutlined,
  DashboardOutlined,
  HistoryOutlined,
  SafetyCertificateOutlined,
  TeamOutlined,
  ThunderboltOutlined,
  UserOutlined,
} from "@ant-design/icons";
import { useQuery } from "@tanstack/react-query";
import { Card, Col, Row, Statistic, Tag, Typography } from "antd";
import { useEffect, useState, startTransition } from "react";

export default function DashboardOverviewPage() {
  const [user, setUser] = useState<SessionUser | null>(null);
  useEffect(() => {
    startTransition(() => {
      setUser(getSessionUser());
    });
  }, []);

  const canViewStudents = Boolean(
    user?.permissions?.includes(PERMISSIONS.VIEW_STUDENTS),
  );
  const canApprove = Boolean(
    user?.permissions?.includes(PERMISSIONS.APPROVE_USERS),
  );

  const studentsQuery = useQuery({
    ...studentsListQueryOptions({ page: 1, limit: 1 }),
    enabled: canViewStudents,
  });

  const pendingTotalQuery = useQuery({
    ...usersPendingQueryOptions({ page: 1, limit: 1 }),
    enabled: canApprove,
    select: (res) => res.meta.total,
  });

  const studentCount = studentsQuery.data?.meta.total ?? "—";
  const pendingCount = canApprove ? (pendingTotalQuery.data ?? "—") : "—";

  const statCardClass =
    "shadow-md shadow-teal-900/5 transition-shadow duration-300 hover:shadow-lg hover:shadow-teal-900/10";

  return (
    <div>
      <DashboardPageHeader
        icon={<DashboardOutlined />}
        title="Overview"
        description="Quick snapshot of enrollment, approvals, and what you can do in this workspace."
      />

      <Row gutter={[16, 16]}>
        <Col xs={24} sm={12} lg={6}>
          <Card
            variant="outlined"
            className={`border-teal-200/70 bg-white/90 ${statCardClass}`}
          >
            <Statistic
              title={
                <span className="text-xs font-medium uppercase tracking-wide text-neutral-500">
                  Students
                </span>
              }
              prefix={<TeamOutlined className="text-teal-600" />}
              value={studentCount}
              loading={studentsQuery.isPending}
              valueStyle={{ color: "#134e4a", fontWeight: 600 }}
            />
          </Card>
        </Col>
        <Col xs={24} sm={12} lg={6}>
          <Card
            variant="outlined"
            className={`border-amber-200/80 bg-amber-50/60 ${statCardClass}`}
          >
            <Statistic
              title={
                <span className="text-xs font-medium uppercase tracking-wide text-neutral-600">
                  Pending approvals
                </span>
              }
              prefix={<ClockCircleOutlined className="text-amber-700" />}
              value={pendingCount}
              loading={pendingTotalQuery.isPending}
              valueStyle={{ color: "#92400e", fontWeight: 600 }}
            />
          </Card>
        </Col>
        <Col xs={24} sm={12} lg={6}>
          <Card
            variant="outlined"
            className={`border-teal-200/70 bg-white/90 ${statCardClass}`}
          >
            <Statistic
              title={
                <span className="text-xs font-medium uppercase tracking-wide text-neutral-500">
                  Quick actions
                </span>
              }
              prefix={<ThunderboltOutlined className="text-teal-600" />}
              value={4}
              valueStyle={{ color: "#134e4a", fontWeight: 600 }}
            />
          </Card>
        </Col>
        <Col xs={24} sm={12} lg={6}>
          <Card
            variant="outlined"
            className={`border-neutral-200/90 bg-neutral-50/50 ${statCardClass}`}
          >
            <Statistic
              title={
                <span className="text-xs font-medium uppercase tracking-wide text-neutral-500">
                  Staff (placeholder)
                </span>
              }
              prefix={<UserOutlined className="text-neutral-600" />}
              value={1}
              valueStyle={{ color: "#404040", fontWeight: 600 }}
            />
          </Card>
        </Col>
      </Row>

      <Row gutter={[16, 16]} className="mt-6">
        <Col xs={24} lg={14}>
          <Card
            variant="outlined"
            title={
              <span className="flex items-center gap-2 font-semibold">
                <HistoryOutlined className="text-teal-700" />
                Recent activity
              </span>
            }
            className="h-full border-teal-900/10 bg-white/90 shadow-md shadow-teal-900/5"
          >
            <Typography.Paragraph
              type="secondary"
              className="!mb-0 leading-relaxed"
            >
              Activity feed can be wired when your API exposes an audit log.
            </Typography.Paragraph>
          </Card>
        </Col>
        <Col xs={24} lg={10}>
          <Card
            variant="outlined"
            title={
              <span className="flex items-center gap-2 font-semibold">
                <SafetyCertificateOutlined className="text-teal-700" />
                Your access
              </span>
            }
            className="h-full border-teal-900/10 bg-white/90 shadow-md shadow-teal-900/5"
          >
            <Typography.Text
              type="secondary"
              className="mb-3 block text-xs font-medium uppercase tracking-wide"
            >
              Permissions
            </Typography.Text>
            <div className="flex flex-wrap gap-2">
              {(user?.permissions ?? []).map((p) => (
                <Tag
                  key={p}
                  className="m-0 border-teal-200 bg-teal-50 text-teal-900"
                >
                  {p.replace(/_/g, " ")}
                </Tag>
              ))}
            </div>
          </Card>
        </Col>
      </Row>
    </div>
  );
}
