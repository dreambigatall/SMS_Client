"use client";

import "./parent.css";
import {
  childDisplayName,
  ParentChildPicker,
  useSelectedChild,
} from "@/components/dashboard/parent/parent-child-picker";
import {
  Avatar,
  Badge,
  Empty,
  MetricCard,
  MetricGrid,
  PageHeader,
  Panel,
  QuickLinks,
  type QuickLink,
} from "@/components/ui";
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
import dayjs from "dayjs";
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
  const loading = overviewQuery.isPending;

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

  const unread = overview?.unreadAlertCount ?? 0;
  const latestReport = overview?.latestReportCard;

  const links: QuickLink[] = [
    ...(canViewAttendance
      ? [
          {
            href: "/dashboard/parent/alerts",
            label: "Absence alerts",
            description: "See when your child was marked absent at school.",
            icon: <BellOutlined />,
            badge: unread > 0 ? <Badge tone="warning">{unread} new</Badge> : undefined,
          },
          {
            href: "/dashboard/parent/attendance",
            label: "Attendance",
            description: "Daily attendance records and totals.",
            icon: <CalendarOutlined />,
          },
        ]
      : []),
    ...(canViewReportCards
      ? [
          {
            href: "/dashboard/parent/report-cards",
            label: "Report cards",
            description: "Open published report cards, and print or save them as PDF.",
            icon: <FileTextOutlined />,
          },
        ]
      : []),
  ];

  return (
    <div>
      <PageHeader
        icon={<TeamOutlined />}
        title="My children"
        description="Absence alerts, recent attendance and report cards at a glance."
        actions={
          <ParentChildPicker
            value={selectedChildId}
            onChange={selectChild}
          />
        }
      />

      {children.length === 0 ? (
        <Panel>
          <Empty description="No children are linked to your account yet. Contact the school office if this looks wrong." />
        </Panel>
      ) : (
        <>
          <Panel className="mb-4">
            <div className="parent-child-summary">
              <Avatar name={childDisplayName(selectedChild)} size="lg" />
              <div>
                <p className="parent-child-name">{childDisplayName(selectedChild)}</p>
                <p className="parent-child-meta">
                  {selectedChild?.admissionNumber
                    ? `Admission no. ${selectedChild.admissionNumber}`
                    : "Choose a child to continue"}
                  {sectionLabel ? ` · ${sectionLabel}` : ""}
                </p>
              </div>
            </div>
          </Panel>

          {canViewAttendance || canViewReportCards ? (
            <MetricGrid label={`Numbers for ${childDisplayName(selectedChild)}`} className="mb-4">
              {canViewAttendance ? (
                <MetricCard
                  label="Unread absence alerts"
                  value={unread}
                  hint={unread > 0 ? "Open the alerts to see the days" : "Nothing new"}
                  icon={<BellOutlined />}
                  tone={unread > 0 ? "amber" : "calm"}
                  href="/dashboard/parent/alerts"
                  loading={loading}
                />
              ) : null}
              {canViewAttendance ? (
                <MetricCard
                  label="Present (last 30 days)"
                  value={overview?.monthAttendance?.totals.PRESENT ?? 0}
                  hint={`Absent: ${overview?.monthAttendance?.totals.ABSENT ?? 0}`}
                  icon={<CalendarOutlined />}
                  tone="green"
                  href="/dashboard/parent/attendance"
                  loading={loading}
                />
              ) : null}
              {canViewReportCards ? (
                <MetricCard
                  label="Latest report average"
                  value={latestReport?.averageScore ? Number(latestReport.averageScore) : undefined}
                  hint={
                    latestReport
                      ? `${[latestReport.academicYear?.name, latestReport.academicTerm?.name]
                          .filter(Boolean)
                          .join(" · ")} · ${dayjs(latestReport.publishedAt).format("MMM D, YYYY")}`
                      : "No published report yet"
                  }
                  icon={<FileTextOutlined />}
                  tone="blue"
                  href="/dashboard/parent/report-cards"
                  loading={loading}
                />
              ) : null}
            </MetricGrid>
          ) : null}

          {links.length ? (
            <Panel title="Go to">
              <QuickLinks links={links} />
            </Panel>
          ) : null}
        </>
      )}
    </div>
  );
}
