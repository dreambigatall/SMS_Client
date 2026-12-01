import {
  ApartmentOutlined,
  AuditOutlined,
  BellOutlined,
  BookOutlined,
  CalculatorOutlined,
  CalendarOutlined,
  CheckSquareOutlined,
  DashboardOutlined,
  DatabaseOutlined,
  FileDoneOutlined,
  FileTextOutlined,
  FormOutlined,
  HomeOutlined,
  IdcardOutlined,
  LockOutlined,
  ProfileOutlined,
  ReadOutlined,
  SafetyCertificateOutlined,
  ScheduleOutlined,
  SettingOutlined,
  SolutionOutlined,
  TableOutlined,
  TeamOutlined,
  UserAddOutlined,
  UsergroupAddOutlined,
} from "@ant-design/icons";
import { PERMISSIONS } from "@/lib/constants";
import type { SessionUser } from "@/lib/session-user";
import type { ReactNode } from "react";

export type NavItem = { key: string; label: string; icon: ReactNode };
/**
 * A sidebar group. Groups with a label and more than one item render as a
 * collapsible submenu (with `icon`); `heading` is the small section title
 * shown above consecutive groups that share it.
 */
export type NavSection = {
  key: string;
  label?: string;
  icon?: ReactNode;
  heading?: string;
  items: NavItem[];
};

const can = (user: SessionUser, perm: string) =>
  Boolean(user.permissions?.includes(perm));

const ACADEMIC_PERMISSIONS = [
  PERMISSIONS.VIEW_ACADEMICS,
  PERMISSIONS.MANAGE_ACADEMIC_YEARS,
  PERMISSIONS.MANAGE_ACADEMIC_TERMS,
  PERMISSIONS.MANAGE_CLASS_LEVELS,
  PERMISSIONS.MANAGE_SECTIONS,
  PERMISSIONS.MANAGE_SUBJECTS,
  PERMISSIONS.MANAGE_TEACHER_ASSIGNMENTS,
  PERMISSIONS.MANAGE_ENROLLMENTS,
  PERMISSIONS.TAKE_ATTENDANCE,
  PERMISSIONS.VIEW_ATTENDANCE,
  PERMISSIONS.MANAGE_ATTENDANCE,
  PERMISSIONS.ENTER_GRADES,
  PERMISSIONS.VIEW_GRADEBOOK,
  PERMISSIONS.MANAGE_GRADEBOOK,
  PERMISSIONS.MANAGE_EXAMS,
  PERMISSIONS.ENTER_EXAM_SCORES,
  PERMISSIONS.VIEW_EXAM_SCORES,
  PERMISSIONS.MANAGE_RESULT_RULES,
  PERMISSIONS.VIEW_RESULT_RULES,
  PERMISSIONS.MANAGE_ONLINE_EXAMS,
  PERMISSIONS.AUTHOR_ONLINE_EXAMS,
];

export function canOpenAcademics(user: SessionUser | null): boolean {
  if (!user) return false;
  return (
    ACADEMIC_PERMISSIONS.some((p) => can(user, p)) ||
    Boolean(user.roles?.some((r) => r.name?.toLowerCase() === "teacher"))
  );
}

export function canOpenParentPortal(user: SessionUser | null): boolean {
  if (!user) return false;
  return (
    user.profileType === "PARENT" || can(user, PERMISSIONS.VIEW_PARENT_PORTAL)
  );
}

/** Parent-portal-only accounts get a short, child-focused menu. */
export function isParentOnly(user: SessionUser | null): boolean {
  if (!user || !canOpenParentPortal(user)) return false;
  return (
    !can(user, PERMISSIONS.APPROVE_USERS) &&
    !can(user, PERMISSIONS.VIEW_STUDENTS) &&
    !canOpenAcademics(user) &&
    !can(user, PERMISSIONS.MANAGE_ROLES)
  );
}

function parentItems(user: SessionUser, homeLabel: string): NavItem[] {
  return [
    { key: "/dashboard/parent", label: homeLabel, icon: <HomeOutlined /> },
    ...(can(user, PERMISSIONS.VIEW_CHILD_ATTENDANCE)
      ? [
          {
            key: "/dashboard/parent/alerts",
            label: "Alerts",
            icon: <BellOutlined />,
          },
          {
            key: "/dashboard/parent/attendance",
            label: "Attendance",
            icon: <CheckSquareOutlined />,
          },
        ]
      : []),
    ...(can(user, PERMISSIONS.VIEW_CHILD_REPORT_CARDS)
      ? [
          {
            key: "/dashboard/parent/report-cards",
            label: "Report cards",
            icon: <FileTextOutlined />,
          },
        ]
      : []),
  ];
}

/**
 * The sidebar, grouped by what people do. Empty groups are dropped.
 * Visibility mirrors what each page's API allows, so nobody sees links that
 * would only show "missing permission".
 */
export function buildNav(user: SessionUser | null): NavSection[] {
  if (!user) return [];

  if (user.profileType === "STUDENT") {
    return [
      {
        key: "student",
        heading: "Overview",
        items: [
          { key: "/dashboard/student", label: "My dashboard", icon: <DashboardOutlined /> },
          { key: "/dashboard/student/exams", label: "My exams", icon: <FormOutlined /> },
        ],
      },
    ];
  }

  if (isParentOnly(user)) {
    return [
      { key: "parent", heading: "Overview", items: parentItems(user, "My children") },
    ];
  }

  const academics = canOpenAcademics(user);
  const onlineExams =
    can(user, PERMISSIONS.MANAGE_ONLINE_EXAMS) ||
    can(user, PERMISSIONS.AUTHOR_ONLINE_EXAMS);
  // Staff only see the parent portal when they actually have children linked.
  const showParent =
    canOpenParentPortal(user) &&
    (user.profileType === "PARENT" || Boolean(user.children?.length));

  const sections: NavSection[] = [
    {
      key: "home",
      heading: "Overview",
      items: [
        { key: "/dashboard", label: "Dashboard", icon: <DashboardOutlined /> },
      ],
    },
    {
      key: "people",
      label: "People",
      icon: <TeamOutlined />,
      heading: "School",
      items: [
        ...(can(user, PERMISSIONS.VIEW_STUDENTS)
          ? [{ key: "/dashboard/students", label: "Students", icon: <IdcardOutlined /> }]
          : []),
        ...(can(user, PERMISSIONS.APPROVE_USERS)
          ? [
              { key: "/dashboard/users", label: "Users", icon: <TeamOutlined /> },
              { key: "/dashboard/approvals", label: "Approvals", icon: <AuditOutlined /> },
            ]
          : []),
        ...(can(user, PERMISSIONS.GENERATE_INVITE_CODES)
          ? [{ key: "/dashboard/invites", label: "Invite codes", icon: <UserAddOutlined /> }]
          : []),
      ],
    },
    {
      key: "academics",
      label: "School setup",
      icon: <ApartmentOutlined />,
      heading: "School",
      items: academics
        ? [
            { key: "/dashboard/academics/calendar", label: "Calendar", icon: <CalendarOutlined /> },
            { key: "/dashboard/academics/classes", label: "Classes", icon: <ApartmentOutlined /> },
            { key: "/dashboard/academics/subjects", label: "Subjects", icon: <BookOutlined /> },
            { key: "/dashboard/academics/staffing", label: "Staffing", icon: <SolutionOutlined /> },
            { key: "/dashboard/academics/enrollment", label: "Enrollment", icon: <UsergroupAddOutlined /> },
          ]
        : [],
    },
    {
      key: "teaching",
      label: "Teaching",
      icon: <ReadOutlined />,
      heading: "Academics",
      items: academics
        ? [
            { key: "/dashboard/academics/teaching-dashboard", label: "Daily dashboard", icon: <ScheduleOutlined /> },
            { key: "/dashboard/academics/attendance", label: "Attendance", icon: <CheckSquareOutlined /> },
            { key: "/dashboard/academics/gradebook", label: "Gradebook", icon: <TableOutlined /> },
            { key: "/dashboard/academics/teacher-view", label: "My classes", icon: <ProfileOutlined /> },
          ]
        : [],
    },
    {
      key: "assessments",
      label: "Exams & results",
      icon: <FileDoneOutlined />,
      heading: "Academics",
      items: [
        ...(academics
          ? [{ key: "/dashboard/academics/exams", label: "Exam periods", icon: <FileDoneOutlined /> }]
          : []),
        ...(onlineExams
          ? [
              { key: "/dashboard/academics/online-exams", label: "Online exams", icon: <FormOutlined /> },
              { key: "/dashboard/academics/question-bank", label: "Question bank", icon: <DatabaseOutlined /> },
            ]
          : []),
        ...(academics
          ? [
              { key: "/dashboard/academics/result-rules", label: "Result rules", icon: <CalculatorOutlined /> },
              { key: "/dashboard/academics/report-cards", label: "Report cards", icon: <FileTextOutlined /> },
            ]
          : []),
      ],
    },
    ...(showParent
      ? [
          {
            key: "parent",
            label: "My children",
            icon: <HomeOutlined />,
            heading: "Family",
            items: parentItems(user, "Overview"),
          },
        ]
      : []),
    {
      key: "admin",
      label: "Administration",
      icon: <SafetyCertificateOutlined />,
      heading: "Administration",
      items: can(user, PERMISSIONS.MANAGE_ROLES)
        ? [{ key: "/dashboard/roles", label: "Roles & permissions", icon: <SafetyCertificateOutlined /> }]
        : [],
    },
  ];

  return sections.filter((s) => s.items.length > 0);
}

/** Pages reachable from the header, not the sidebar. */
export const ACCOUNT_ITEMS: NavItem[] = [
  { key: "/dashboard/settings", label: "Settings", icon: <SettingOutlined /> },
  { key: "/dashboard/account/password", label: "Password & sessions", icon: <LockOutlined /> },
];

/** Longest nav key matching the path, so detail pages highlight their parent. */
export function findActive(
  sections: NavSection[],
  pathname: string | null,
): { section?: NavSection; item?: NavItem } {
  if (!pathname) return {};
  let best: { section?: NavSection; item?: NavItem } = {};
  let bestLength = -1;
  const all = [...sections, { key: "account", label: "Account", items: ACCOUNT_ITEMS }];
  for (const section of all) {
    for (const item of section.items) {
      const matches =
        pathname === item.key ||
        (item.key !== "/dashboard" && pathname.startsWith(`${item.key}/`));
      if (matches && item.key.length > bestLength) {
        best = { section, item };
        bestLength = item.key.length;
      }
    }
  }
  return best;
}
