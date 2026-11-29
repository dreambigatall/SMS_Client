"use client";

import {
  BellOutlined,
  BookOutlined,
  DashboardOutlined,
  DownOutlined,
  FormOutlined,
  IdcardOutlined,
  SafetyCertificateOutlined,
  SettingOutlined,
  TeamOutlined,
  UserAddOutlined,
  UserOutlined,
} from "@ant-design/icons";
import { BRAND_NAME, PERMISSIONS } from "@/lib/constants";
import type { SessionUser } from "@/lib/session-user";
import {
  getCurrentUser,
  logout,
} from "@/store/serverstate/server/auth/mutation";
import { clearFullAuth } from "@/store/uistate/auth-logout";
import { getAccessToken } from "@/store/uistate/auth-session";
import { getOnboarding } from "@/store/uistate/onboarding-session";
import { getSessionUser } from "@/store/uistate/user-session";
import type { MenuProps } from "antd";
import {
  Avatar,
  Badge,
  ConfigProvider,
  Dropdown,
  Layout,
  Menu,
  Spin,
  Typography,
} from "antd";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useEffect, useMemo, useState, type ReactNode } from "react";

const { Header, Sider, Content } = Layout;
const { Text } = Typography;

const SIDEBAR_WIDTH = 260;
const SIDEBAR_COLLAPSED = 72;
const PASSWORD_PAGE = "/dashboard/account/password";

/** Where each account type lands after sign-in / on bare /dashboard. */
function mustChangePasswordRedirect(
  u: SessionUser | null,
  pathname: string | null,
): string | null {
  if (!u?.mustChangePassword || pathname === PASSWORD_PAGE) return null;
  return `${PASSWORD_PAGE}?required=1`;
}

function GraduationCapIcon() {
  return (
    <svg
      width="22"
      height="22"
      viewBox="0 0 24 24"
      fill="none"
      aria-hidden
      xmlns="http://www.w3.org/2000/svg"
    >
      <path
        d="M12 3L2 8.5L12 14L22 8.5L12 3Z"
        stroke="currentColor"
        strokeWidth="1.75"
        strokeLinejoin="round"
      />
      <path
        d="M5 11.5V16.5C5 16.5 8 19 12 19C16 19 19 16.5 19 16.5V11.5"
        stroke="currentColor"
        strokeWidth="1.75"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      <path
        d="M22 8.5V14"
        stroke="currentColor"
        strokeWidth="1.75"
        strokeLinecap="round"
      />
    </svg>
  );
}

function hasPermission(user: SessionUser | null, perm: string): boolean {
  return Boolean(user?.permissions?.includes(perm));
}

function hasRole(user: SessionUser | null, roleName: string): boolean {
  return Boolean(
    user?.roles?.some(
      (role) => role.name?.toLowerCase() === roleName.toLowerCase(),
    ),
  );
}

function titleCaseWords(s: string): string {
  return s
    .split(/[\s_]+/)
    .filter(Boolean)
    .map((w) => w.charAt(0).toUpperCase() + w.slice(1).toLowerCase())
    .join(" ");
}

export function DashboardShell({ children }: { children: ReactNode }) {
  const router = useRouter();
  const pathname = usePathname();
  const [authState, setAuthState] = useState<"check" | "in" | "out">("check");
  const [user, setUser] = useState<SessionUser | null>(null);
  const [collapsed, setCollapsed] = useState(false);
  const [menuOpenKeys, setMenuOpenKeys] = useState<string[]>([]);

  const canOpenAcademics = useMemo(() => {
    if (!user) return false;
    return (
      hasPermission(user, PERMISSIONS.VIEW_ACADEMICS) ||
      hasPermission(user, PERMISSIONS.MANAGE_ACADEMIC_YEARS) ||
      hasPermission(user, PERMISSIONS.MANAGE_ACADEMIC_TERMS) ||
      hasPermission(user, PERMISSIONS.MANAGE_CLASS_LEVELS) ||
      hasPermission(user, PERMISSIONS.MANAGE_SECTIONS) ||
      hasPermission(user, PERMISSIONS.MANAGE_SUBJECTS) ||
      hasPermission(user, PERMISSIONS.MANAGE_TEACHER_ASSIGNMENTS) ||
      hasPermission(user, PERMISSIONS.MANAGE_ENROLLMENTS) ||
      hasPermission(user, PERMISSIONS.TAKE_ATTENDANCE) ||
      hasPermission(user, PERMISSIONS.VIEW_ATTENDANCE) ||
      hasPermission(user, PERMISSIONS.MANAGE_ATTENDANCE) ||
      hasPermission(user, PERMISSIONS.ENTER_GRADES) ||
      hasPermission(user, PERMISSIONS.VIEW_GRADEBOOK) ||
      hasPermission(user, PERMISSIONS.MANAGE_GRADEBOOK) ||
      hasPermission(user, PERMISSIONS.MANAGE_EXAMS) ||
      hasPermission(user, PERMISSIONS.ENTER_EXAM_SCORES) ||
      hasPermission(user, PERMISSIONS.VIEW_EXAM_SCORES) ||
      hasPermission(user, PERMISSIONS.MANAGE_RESULT_RULES) ||
      hasPermission(user, PERMISSIONS.VIEW_RESULT_RULES) ||
      hasPermission(user, PERMISSIONS.MANAGE_ONLINE_EXAMS) ||
      hasPermission(user, PERMISSIONS.AUTHOR_ONLINE_EXAMS) ||
      hasRole(user, "Teacher")
    );
  }, [user]);

  const canOpenParentPortal = useMemo(() => {
    if (!user) return false;
    return (
      user.profileType === "PARENT" ||
      hasPermission(user, PERMISSIONS.VIEW_PARENT_PORTAL)
    );
  }, [user]);

  const isStudentUser = user?.profileType === "STUDENT";
  const canAuthorOnlineExams =
    hasPermission(user, PERMISSIONS.MANAGE_ONLINE_EXAMS) ||
    hasPermission(user, PERMISSIONS.AUTHOR_ONLINE_EXAMS);

  const isParentOnlyUser = useMemo(() => {
    if (!user || !canOpenParentPortal) return false;
    return (
      !hasPermission(user, PERMISSIONS.APPROVE_USERS) &&
      !hasPermission(user, PERMISSIONS.VIEW_STUDENTS) &&
      !canOpenAcademics &&
      !hasPermission(user, PERMISSIONS.MANAGE_ROLES)
    );
  }, [canOpenAcademics, canOpenParentPortal, user]);

  useEffect(() => {
    let cancelled = false;
    const t = getAccessToken();
    const u = getSessionUser();
    const ok = Boolean(t && u);
    if (!ok) {
      clearFullAuth();
      queueMicrotask(() => {
        if (!cancelled) setAuthState("out");
      });
      const next = encodeURIComponent(pathname || "/dashboard");
      router.replace(`/login?next=${next}`);
      return;
    }
    queueMicrotask(() => {
      if (cancelled) return;
      setUser(u);
      setAuthState("in");
      const forced = mustChangePasswordRedirect(u, pathname);
      if (forced) {
        router.replace(forced);
        return;
      }
      const onboarding = getOnboarding();
      const isSchoolStaff =
        u?.profileType !== "PARENT" && u?.profileType !== "STUDENT";
      if (onboarding?.showWizard && isSchoolStaff) {
        router.replace("/onboarding");
      }
    });

    const syncLatestSession = async () => {
      try {
        await getCurrentUser();
        if (cancelled) return;
        setUser(getSessionUser());
        setAuthState("in");
        const onboarding = getOnboarding();
        const refreshedUser = getSessionUser();
        const forced = mustChangePasswordRedirect(refreshedUser, pathname);
        if (forced) {
          router.replace(forced);
          return;
        }
        if (
          onboarding?.showWizard &&
          refreshedUser?.profileType !== "PARENT" &&
          refreshedUser?.profileType !== "STUDENT"
        ) {
          router.replace("/onboarding");
        }
      } catch {
        if (cancelled) return;
        clearFullAuth();
        setAuthState("out");
        const next = encodeURIComponent(pathname || "/dashboard");
        router.replace(`/login?next=${next}`);
      }
    };

    void syncLatestSession();
    const onVisibilityChange = () => {
      if (document.visibilityState === "visible") void syncLatestSession();
    };
    window.addEventListener("focus", syncLatestSession);
    document.addEventListener("visibilitychange", onVisibilityChange);
    return () => {
      cancelled = true;
      window.removeEventListener("focus", syncLatestSession);
      document.removeEventListener("visibilitychange", onVisibilityChange);
    };
  }, [pathname, router]);

  useEffect(() => {
    if (authState !== "in" || pathname !== "/dashboard") return;
    if (isStudentUser) router.replace("/dashboard/student");
    else if (isParentOnlyUser) router.replace("/dashboard/parent");
  }, [authState, isParentOnlyUser, isStudentUser, pathname, router]);

  const flatRouteKeys = useMemo(() => {
    const keys: string[] = ["/dashboard", PASSWORD_PAGE];
    if (!user) return keys;
    if (isStudentUser) {
      keys.push("/dashboard/student", "/dashboard/student/exams");
    }
    if (canOpenParentPortal) {
      keys.push(
        "/dashboard/parent",
        "/dashboard/parent/alerts",
        "/dashboard/parent/attendance",
        "/dashboard/parent/report-cards",
      );
    }
    if (hasPermission(user, PERMISSIONS.MANAGE_ROLES))
      keys.push("/dashboard/roles");
    if (hasPermission(user, PERMISSIONS.GENERATE_INVITE_CODES))
      keys.push("/dashboard/invites");
    if (hasPermission(user, PERMISSIONS.APPROVE_USERS)) {
      keys.push("/dashboard/approvals", "/dashboard/users");
    }
    if (hasPermission(user, PERMISSIONS.VIEW_STUDENTS))
      keys.push("/dashboard/students");
    if (canOpenAcademics) {
      keys.push(
        "/dashboard/academics",
        "/dashboard/academics/calendar",
        "/dashboard/academics/classes",
        "/dashboard/academics/subjects",
        "/dashboard/academics/staffing",
        "/dashboard/academics/enrollment",
        "/dashboard/academics/teaching-dashboard",
        "/dashboard/academics/attendance",
        "/dashboard/academics/gradebook",
        "/dashboard/academics/exams",
        "/dashboard/academics/online-exams",
        "/dashboard/academics/question-bank",
        "/dashboard/academics/result-rules",
        "/dashboard/academics/report-cards",
        "/dashboard/academics/teacher-view",
      );
    }
    keys.push("/dashboard/settings");
    return keys;
  }, [canOpenAcademics, canOpenParentPortal, isStudentUser, user]);

  const selectedKey = useMemo(() => {
    if (!pathname) return "/dashboard";
    const exact = flatRouteKeys.find((k) => pathname === k);
    if (exact) return exact;
    const byPrefix = [...flatRouteKeys]
      .filter((k) => k !== "/dashboard" && pathname.startsWith(`${k}/`))
      .sort((a, b) => b.length - a.length)[0];
    if (byPrefix) return byPrefix;
    if (pathname.startsWith("/dashboard")) return pathname;
    return "/dashboard";
  }, [pathname, flatRouteKeys]);

  const academicsOpen = Boolean(pathname?.startsWith("/dashboard/academics"));

  useEffect(() => {
    if (academicsOpen) {
      setMenuOpenKeys((keys) =>
        keys.includes("academics-submenu")
          ? keys
          : [...keys, "academics-submenu"],
      );
    }
  }, [academicsOpen, pathname]);

  const mainMenuItems: MenuProps["items"] = useMemo(() => {
    const u = user;
    if (!u) return [];
    if (isStudentUser) {
      return [
        {
          key: "/dashboard/student",
          icon: <DashboardOutlined />,
          label: "My dashboard",
        },
        {
          key: "/dashboard/student/exams",
          icon: <FormOutlined />,
          label: "My exams",
        },
      ];
    }
    const items: NonNullable<MenuProps["items"]> = [
      {
        key: isParentOnlyUser ? "/dashboard/parent" : "/dashboard",
        icon: <DashboardOutlined />,
        label: isParentOnlyUser ? "My children" : "Dashboard",
      },
    ];
    if (isParentOnlyUser) {
      if (hasPermission(u, PERMISSIONS.VIEW_CHILD_ATTENDANCE)) {
        items.push({
          key: "/dashboard/parent/alerts",
          icon: <BellOutlined />,
          label: "Alerts",
        });
        items.push({
          key: "/dashboard/parent/attendance",
          icon: <BookOutlined />,
          label: "Attendance",
        });
      }
      if (hasPermission(u, PERMISSIONS.VIEW_CHILD_REPORT_CARDS)) {
        items.push({
          key: "/dashboard/parent/report-cards",
          icon: <IdcardOutlined />,
          label: "Report cards",
        });
      }
    } else if (canOpenParentPortal) {
      items.push({
        key: "parent-submenu",
        icon: <TeamOutlined />,
        label: "Parent portal",
        children: [
          { key: "/dashboard/parent", label: "Overview" },
          ...(hasPermission(u, PERMISSIONS.VIEW_CHILD_ATTENDANCE)
            ? [
                { key: "/dashboard/parent/alerts", label: "Alerts" },
                { key: "/dashboard/parent/attendance", label: "Attendance" },
              ]
            : []),
          ...(hasPermission(u, PERMISSIONS.VIEW_CHILD_REPORT_CARDS)
            ? [{ key: "/dashboard/parent/report-cards", label: "Report cards" }]
            : []),
        ],
      });
    }
    if (hasPermission(u, PERMISSIONS.MANAGE_ROLES)) {
      items.push({
        key: "/dashboard/roles",
        icon: <SafetyCertificateOutlined />,
        label: "Roles & permissions",
      });
    }
    if (hasPermission(u, PERMISSIONS.GENERATE_INVITE_CODES)) {
      items.push({
        key: "/dashboard/invites",
        icon: <UserAddOutlined />,
        label: "Invite codes",
      });
    }
    if (hasPermission(u, PERMISSIONS.APPROVE_USERS)) {
      items.push({
        key: "/dashboard/approvals",
        icon: <UserOutlined />,
        label: "Approvals",
      });
      items.push({
        key: "/dashboard/users",
        icon: <UserOutlined />,
        label: "Users",
      });
    }
    if (hasPermission(u, PERMISSIONS.VIEW_STUDENTS)) {
      items.push({
        key: "/dashboard/students",
        icon: <IdcardOutlined />,
        label: "Students",
      });
    }
    if (canOpenAcademics) {
      items.push({
        key: "academics-submenu",
        icon: <BookOutlined />,
        label: "Academics",
        children: [
          { key: "/dashboard/academics/calendar", label: "Calendar" },
          { key: "/dashboard/academics/classes", label: "Classes" },
          { key: "/dashboard/academics/subjects", label: "Subjects" },
          { key: "/dashboard/academics/staffing", label: "Staffing" },
          { key: "/dashboard/academics/enrollment", label: "Enrollment" },
          {
            key: "/dashboard/academics/teaching-dashboard",
            label: "Daily dashboard",
          },
          { key: "/dashboard/academics/attendance", label: "Attendance" },
          { key: "/dashboard/academics/gradebook", label: "Gradebook" },
          { key: "/dashboard/academics/exams", label: "Exams" },
          ...(canAuthorOnlineExams
            ? [
                {
                  key: "/dashboard/academics/online-exams",
                  label: "Online exams",
                },
                {
                  key: "/dashboard/academics/question-bank",
                  label: "Question bank",
                },
              ]
            : []),
          { key: "/dashboard/academics/result-rules", label: "Result rules" },
          { key: "/dashboard/academics/report-cards", label: "Report cards" },
          { key: "/dashboard/academics/teacher-view", label: "Teacher view" },
        ],
      });
    }
    return items;
  }, [
    canAuthorOnlineExams,
    canOpenAcademics,
    canOpenParentPortal,
    isParentOnlyUser,
    isStudentUser,
    user,
  ]);

  const settingsMenuItems: MenuProps["items"] = [
    {
      key: "/dashboard/settings",
      icon: <SettingOutlined />,
      label: "Settings",
    },
  ];

  if (authState === "check") {
    return (
      <div
        className="flex min-h-screen items-center justify-center"
        style={{ background: "var(--ds-surface)" }}
      >
        <div className="ds-card px-10 py-8">
          <div className="flex flex-col items-center gap-3">
            <Spin size="large" />
            <Typography.Text type="secondary">Checking session…</Typography.Text>
          </div>
        </div>
      </div>
    );
  }

  if (authState === "out") return null;

  const displayName =
    [user?.firstName, user?.lastName].filter(Boolean).join(" ") || "Account";
  const roleLabel = titleCaseWords(String(user?.profileType ?? "Staff")).toUpperCase();
  const siderWidth = collapsed ? SIDEBAR_COLLAPSED : SIDEBAR_WIDTH;

  return (
    <ConfigProvider
      theme={{
        token: {
          colorPrimary: "#091426",
          borderRadius: 4,
          fontFamily: 'var(--font-inter, "Inter"), ui-sans-serif, system-ui, sans-serif',
        },
        components: {
          Layout: {
            siderBg: "#ffffff",
            headerBg: "#ffffff",
            bodyBg: "#f7f9fb",
          },
          Button: {
            primaryShadow: "none",
          },
        },
      }}
    >
      <Layout style={{ minHeight: "100vh" }}>
        <Sider
          trigger={null}
          collapsible
          collapsed={collapsed}
          width={SIDEBAR_WIDTH}
          collapsedWidth={SIDEBAR_COLLAPSED}
          theme="light"
          className="ds-sidebar"
          style={{
            overflow: "hidden",
            height: "100vh",
            position: "fixed",
            left: 0,
            top: 0,
            bottom: 0,
            zIndex: 100,
            display: "flex",
            flexDirection: "column",
          }}
          onCollapse={setCollapsed}
        >
          <div
            style={{
              padding: collapsed ? "20px 16px" : "24px 24px 20px",
              flexShrink: 0,
            }}
          >
            <Link
              href="/dashboard"
              style={{
                display: "flex",
                alignItems: "center",
                gap: 12,
                textDecoration: "none",
                color: "var(--ds-primary)",
              }}
            >
              <span
                style={{
                  display: "flex",
                  alignItems: "center",
                  justifyContent: "center",
                  width: 36,
                  height: 36,
                  borderRadius: 8,
                  background: "var(--ds-surface-container-low)",
                  color: "var(--ds-primary)",
                }}
              >
                <GraduationCapIcon />
              </span>
              {!collapsed ? (
                <div style={{ lineHeight: 1.25, minWidth: 0 }}>
                  <Text
                    strong
                    style={{
                      display: "block",
                      fontSize: 16,
                      color: "var(--ds-primary)",
                    }}
                  >
                    {BRAND_NAME}
                  </Text>
                  <Text
                    style={{
                      display: "block",
                      fontSize: 13,
                      color: "var(--ds-on-surface-variant)",
                    }}
                  >
                    Workspace
                  </Text>
                </div>
              ) : null}
            </Link>
          </div>

          <div className="ds-sidebar-nav-scroll">
            <Menu
              mode="inline"
              selectedKeys={[selectedKey]}
              openKeys={menuOpenKeys}
              onOpenChange={setMenuOpenKeys}
              items={mainMenuItems}
              className="ds-sidebar-menu"
              onClick={({ key }) => {
                if (key.startsWith("/")) router.push(key);
              }}
            />
          </div>

          <div
            style={{
              flexShrink: 0,
              borderTop: "1px solid var(--ds-border)",
              paddingTop: 8,
              paddingBottom: 16,
            }}
          >
            <Menu
              mode="inline"
              selectedKeys={
                selectedKey === "/dashboard/settings"
                  ? ["/dashboard/settings"]
                  : []
              }
              items={settingsMenuItems}
              className="ds-sidebar-menu"
              onClick={({ key }) => {
                if (key.startsWith("/")) router.push(key);
              }}
            />
          </div>
        </Sider>

        <Layout
          style={{
            marginLeft: siderWidth,
            transition: "margin-left 0.2s ease",
            minHeight: "100vh",
          }}
        >
          <Header
            className="ds-workspace-header"
            style={{
              padding: "0 32px",
              display: "flex",
              alignItems: "center",
              justifyContent: "flex-end",
              height: "var(--ds-header-height)",
              lineHeight: "var(--ds-header-height)",
              position: "sticky",
              top: 0,
              zIndex: 99,
            }}
          >
            <div style={{ display: "flex", alignItems: "center", gap: 28 }}>
              <Badge count={0} size="small" showZero={false}>
                <BellOutlined
                  style={{
                    fontSize: 20,
                    cursor: "pointer",
                    color: "var(--ds-on-surface-variant)",
                  }}
                />
              </Badge>

              <Dropdown
                trigger={["click"]}
                menu={{
                  items: [
                    { key: "profile", label: "My profile" },
                    { key: "settings", label: "Settings" },
                    { key: "password", label: "Password & sessions" },
                    { type: "divider" },
                    { key: "logout", label: "Log out", danger: true },
                  ],
                  onClick: ({ key, domEvent }) => {
                    domEvent.preventDefault();
                    if (key === "profile" || key === "settings") {
                      router.push("/dashboard/settings");
                      return;
                    }
                    if (key === "password") {
                      router.push(PASSWORD_PAGE);
                      return;
                    }
                    if (key === "logout") {
                      void logout().finally(() => router.replace("/login"));
                    }
                  },
                }}
              >
                <button
                  type="button"
                  style={{
                    display: "flex",
                    alignItems: "center",
                    gap: 12,
                    padding: "6px 14px 6px 6px",
                    borderRadius: 999,
                    border: "1px solid var(--ds-border)",
                    background: "var(--ds-surface-container-lowest)",
                    cursor: "pointer",
                  }}
                >
                  <Avatar
                    size={36}
                    style={{
                      backgroundColor: "var(--ds-secondary-container)",
                      color: "var(--ds-primary)",
                    }}
                    icon={<UserOutlined />}
                  />
                  <div style={{ textAlign: "left", lineHeight: 1.25 }}>
                    <Text
                      strong
                      style={{
                        display: "block",
                        fontSize: 14,
                        color: "var(--ds-on-surface)",
                      }}
                    >
                      {displayName}
                    </Text>
                    <Text
                      style={{
                        display: "block",
                        fontSize: 10,
                        fontWeight: 600,
                        letterSpacing: "0.06em",
                        color: "var(--ds-on-surface-variant)",
                      }}
                    >
                      {roleLabel}
                    </Text>
                  </div>
                  <DownOutlined
                    style={{
                      fontSize: 10,
                      color: "var(--ds-on-surface-variant)",
                    }}
                  />
                </button>
              </Dropdown>
            </div>
          </Header>

          <Content className="ds-page-surface" style={{ padding: 24 }}>
            {children}
          </Content>
        </Layout>
      </Layout>
    </ConfigProvider>
  );
}
