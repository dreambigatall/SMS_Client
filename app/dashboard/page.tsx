"use client";

import { MetricCard, MetricGrid, PageHeader, type MetricTone } from "@/components/ui";
import { PERMISSIONS } from "@/lib/constants";
import type { SessionUser } from "@/lib/session-user";
import { sectionsQueryOptions } from "@/store/serverstate/server/academics/queries";
import { onlineExamsQueryOptions } from "@/store/serverstate/server/online-exams/queries";
import { studentsListQueryOptions } from "@/store/serverstate/server/students/queries";
import { usersPendingQueryOptions } from "@/store/serverstate/server/users/queries";
import { getSessionUser } from "@/store/uistate/user-session";
import {
  ApartmentOutlined,
  AuditOutlined,
  CheckSquareOutlined,
  DashboardOutlined,
  FormOutlined,
  IdcardOutlined,
  KeyOutlined,
  SafetyCertificateOutlined,
  UserAddOutlined,
} from "@ant-design/icons";
import { useQuery } from "@tanstack/react-query";
import Link from "next/link";
import { startTransition, useEffect, useState, type ReactNode } from "react";

type Metric = {
  key: string;
  label: string;
  value: number | undefined;
  loading: boolean;
  href: string;
  hint: string;
  icon: ReactNode;
  tone: MetricTone;
};

type QuickLink = {
  href: string;
  label: string;
  description: string;
  icon: ReactNode;
};

export default function DashboardOverviewPage() {
  const [user, setUser] = useState<SessionUser | null>(null);
  useEffect(() => {
    startTransition(() => setUser(getSessionUser()));
  }, []);

  const can = (perm: string) => Boolean(user?.permissions?.includes(perm));
  const canViewStudents = can(PERMISSIONS.VIEW_STUDENTS);
  const canApprove = can(PERMISSIONS.APPROVE_USERS);
  const canSeeClasses =
    can(PERMISSIONS.VIEW_ACADEMICS) || can(PERMISSIONS.MANAGE_SECTIONS);
  const canOnlineExams =
    can(PERMISSIONS.MANAGE_ONLINE_EXAMS) || can(PERMISSIONS.AUTHOR_ONLINE_EXAMS);

  const studentsQuery = useQuery({
    ...studentsListQueryOptions({ page: 1, limit: 1 }),
    enabled: canViewStudents,
  });
  const pendingQuery = useQuery({
    ...usersPendingQueryOptions({ page: 1, limit: 1 }),
    enabled: canApprove,
    select: (res) => res.meta.total,
  });
  const sectionsQuery = useQuery({
    ...sectionsQueryOptions(),
    enabled: canSeeClasses,
  });
  const examsQuery = useQuery({
    ...onlineExamsQueryOptions({ status: "PUBLISHED" }),
    enabled: canOnlineExams,
  });

  const metrics: Metric[] = [
    ...(canViewStudents
      ? [
          {
            key: "students",
            label: "Students",
            value: studentsQuery.data?.meta.total,
            loading: studentsQuery.isPending,
            href: "/dashboard/students",
            hint: "In your school's directory",
            icon: <IdcardOutlined />,
            tone: "blue" as const,
          },
        ]
      : []),
    ...(canSeeClasses
      ? [
          {
            key: "classes",
            label: "Classes",
            value: sectionsQuery.data?.length,
            loading: sectionsQuery.isPending,
            href: "/dashboard/academics/classes",
            hint: "Sections across all grades",
            icon: <ApartmentOutlined />,
            tone: "green" as const,
          },
        ]
      : []),
    ...(canOnlineExams
      ? [
          {
            key: "exams",
            label: "Published online exams",
            value: examsQuery.data?.length,
            loading: examsQuery.isPending,
            href: "/dashboard/academics/online-exams",
            hint: "Visible to students now",
            icon: <FormOutlined />,
            tone: "violet" as const,
          },
        ]
      : []),
    ...(canApprove
      ? [
          {
            key: "approvals",
            label: "Waiting for approval",
            value: pendingQuery.data,
            loading: pendingQuery.isPending,
            href: "/dashboard/approvals",
            hint: "New staff and parent sign-ups",
            icon: <AuditOutlined />,
            tone: (pendingQuery.data ? "amber" : "calm") as MetricTone,
          },
        ]
      : []),
  ];

  const links: QuickLink[] = [
    ...(can(PERMISSIONS.CREATE_STUDENT)
      ? [{ href: "/dashboard/students", label: "Enroll a student", description: "Add a student and their admission number", icon: <IdcardOutlined /> }]
      : []),
    ...(can(PERMISSIONS.MANAGE_STUDENT_ACCOUNTS)
      ? [{ href: "/dashboard/students", label: "Create student logins", description: "Give students access to exams", icon: <KeyOutlined /> }]
      : []),
    ...(canOnlineExams
      ? [{ href: "/dashboard/academics/online-exams", label: "Create an online exam", description: "Timed quizzes, optionally in Safe Exam Browser", icon: <FormOutlined /> }]
      : []),
    ...(can(PERMISSIONS.TAKE_ATTENDANCE)
      ? [{ href: "/dashboard/academics/attendance", label: "Take attendance", description: "Mark today's register for your classes", icon: <CheckSquareOutlined /> }]
      : []),
    ...(can(PERMISSIONS.MANAGE_SECTIONS)
      ? [{ href: "/dashboard/academics/classes", label: "Set up classes", description: "Grades, streams and sections", icon: <ApartmentOutlined /> }]
      : []),
    ...(can(PERMISSIONS.GENERATE_INVITE_CODES)
      ? [{ href: "/dashboard/invites", label: "Invite staff or parents", description: "Share a sign-up code", icon: <UserAddOutlined /> }]
      : []),
    ...(canApprove
      ? [{ href: "/dashboard/approvals", label: "Review sign-ups", description: "Approve new staff and parents", icon: <AuditOutlined /> }]
      : []),
    ...(can(PERMISSIONS.MANAGE_ROLES)
      ? [{ href: "/dashboard/roles", label: "Manage roles", description: "Decide who can do what", icon: <SafetyCertificateOutlined /> }]
      : []),
  ].slice(0, 6);

  const firstName = user?.firstName?.trim();
  const roles = (user?.roles ?? []).map((r) => r.name).filter(Boolean);

  return (
    <div>
      <PageHeader
        icon={<DashboardOutlined />}
        title={firstName ? `Welcome back, ${firstName}` : "Dashboard"}
        description={
          roles.length
            ? `Signed in as ${roles.join(", ")}${user?.schoolCode ? ` at ${user.schoolCode}` : ""}.`
            : "Your school at a glance."
        }
      />

      {metrics.length ? (
        <MetricGrid label="Key numbers">
          {metrics.map((m) => (
            <MetricCard
              key={m.key}
              label={m.label}
              value={m.value}
              hint={m.hint}
              href={m.href}
              loading={m.loading}
              icon={m.icon}
              tone={m.tone}
            />
          ))}
        </MetricGrid>
      ) : null}

      {links.length ? (
        <section className="ds-card mt-6 p-5" aria-labelledby="quick-links-title">
          <h2 id="quick-links-title" className="ds-section-title">
            Common tasks
          </h2>
          <ul className="ds-quick-links">
            {links.map((link) => (
              <li key={link.label}>
                <Link href={link.href} className="ds-quick-link">
                  <span className="ds-quick-link__icon" aria-hidden>
                    {link.icon}
                  </span>
                  <span className="min-w-0">
                    <span className="ds-quick-link__label">{link.label}</span>
                    <span className="ds-quick-link__description">
                      {link.description}
                    </span>
                  </span>
                </Link>
              </li>
            ))}
          </ul>
        </section>
      ) : null}
    </div>
  );
}
