"use client";

import {
  DownOutlined,
  LockOutlined,
  LogoutOutlined,
  MenuFoldOutlined,
  MenuOutlined,
  MenuUnfoldOutlined,
  SettingOutlined,
} from "@ant-design/icons";
import { BRAND_NAME } from "@/lib/constants";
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
  Button,
  ConfigProvider,
  Drawer,
  Dropdown,
  Grid,
  Layout,
  Menu,
  Spin,
  Tooltip,
  Typography,
} from "antd";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useEffect, useMemo, useRef, useState, type ReactNode } from "react";
import {
  buildNav,
  findActive,
  isParentOnly,
  type NavSection,
} from "./nav-config";

const { Header, Sider, Content } = Layout;
const { Text } = Typography;

const SIDEBAR_WIDTH = 260;
const SIDEBAR_COLLAPSED = 72;
const PASSWORD_PAGE = "/dashboard/account/password";
const COLLAPSED_STORAGE_KEY = "school-mgmt:sidebarCollapsed";

/** Where each account type lands after sign-in / on bare /dashboard. */
function mustChangePasswordRedirect(
  u: SessionUser | null,
  pathname: string | null,
): string | null {
  if (!u?.mustChangePassword || pathname === PASSWORD_PAGE) return null;
  return `${PASSWORD_PAGE}?required=1`;
}

function GraduationCapIcon({ size = 20 }: { size?: number }) {
  return (
    <svg
      width={size}
      height={size}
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

function initials(user: SessionUser | null): string {
  const first = user?.firstName?.trim()?.[0] ?? "";
  const last = user?.lastName?.trim()?.[0] ?? "";
  return (first + last).toUpperCase() || "?";
}

/** The role people recognise, e.g. "Principal", rather than "STAFF". */
function roleLabel(user: SessionUser | null): string {
  if (user?.profileType === "STUDENT") return "Student";
  if (user?.profileType === "PARENT") return "Parent";
  const names = (user?.roles ?? []).map((r) => r.name).filter(Boolean);
  if (!names.length) return "Staff";
  return names.length > 1 ? `${names[0]} +${names.length - 1}` : names[0]!;
}

function toMenuItems(
  sections: NavSection[],
  collapsed: boolean,
): MenuProps["items"] {
  type Entry = NonNullable<MenuProps["items"]>[number];
  return sections.flatMap((section, index): Entry[] => {
    const items = section.items.map((item) => ({
      key: item.key,
      icon: item.icon,
      label: item.label,
    }));
    // Collapsed: icon rail with dividers between groups (titles don't fit).
    if (collapsed) {
      return index > 0 ? [{ type: "divider" as const }, ...items] : items;
    }
    return section.label
      ? [{ type: "group" as const, key: section.key, label: section.label, children: items }]
      : items;
  });
}

function SidebarContent({
  user,
  sections,
  selectedKey,
  collapsed,
  onNavigate,
  footer,
}: {
  user: SessionUser | null;
  sections: NavSection[];
  selectedKey: string | undefined;
  collapsed: boolean;
  onNavigate: (key: string) => void;
  footer?: ReactNode;
}) {
  const home = user?.profileType === "STUDENT" ? "/dashboard/student" : "/dashboard";
  const navRef = useRef<HTMLElement>(null);

  // Keep the current page's link visible when the menu is longer than the screen.
  useEffect(() => {
    navRef.current
      ?.querySelector(".ant-menu-item-selected")
      ?.scrollIntoView({ block: "nearest" });
  }, [selectedKey, collapsed]);

  return (
    <div className="ds-sidebar-inner">
      <Link
        href={home}
        className={`ds-brand ${collapsed ? "ds-brand--collapsed" : ""}`}
        aria-label={`${BRAND_NAME} home`}
      >
        <span className="ds-brand__mark">
          <GraduationCapIcon />
        </span>
        {!collapsed ? (
          <span className="ds-brand__text">
            <span className="ds-brand__name">{BRAND_NAME}</span>
            <span className="ds-brand__school">
              {user?.schoolCode ? `School ${user.schoolCode}` : "School workspace"}
            </span>
          </span>
        ) : null}
      </Link>

      <nav ref={navRef} className="ds-sidebar-nav-scroll" aria-label="Main">
        <Menu
          mode="inline"
          inlineCollapsed={collapsed}
          selectedKeys={selectedKey ? [selectedKey] : []}
          items={toMenuItems(sections, collapsed)}
          className="ds-sidebar-menu"
          onClick={({ key }) => onNavigate(key)}
        />
      </nav>

      {footer}
    </div>
  );
}

export function DashboardShell({ children }: { children: ReactNode }) {
  const router = useRouter();
  const pathname = usePathname();
  const screens = Grid.useBreakpoint();
  const [authState, setAuthState] = useState<"check" | "in" | "out">("check");
  const [user, setUser] = useState<SessionUser | null>(null);
  const [collapsedPref, setCollapsedPref] = useState<boolean>(() =>
    typeof window === "undefined"
      ? false
      : localStorage.getItem(COLLAPSED_STORAGE_KEY) === "1",
  );
  const [drawerOpen, setDrawerOpen] = useState(false);

  // Breakpoints follow DESIGN.md: phone = hidden sidebar + menu button,
  // tablet = icon rail, laptop and up = full sidebar (collapsible).
  const isPhone = screens.md === false;
  const isTablet = Boolean(screens.md) && screens.lg === false;
  const collapsed = isTablet || collapsedPref;

  const sections = useMemo(() => buildNav(user), [user]);
  const active = useMemo(() => findActive(sections, pathname), [sections, pathname]);
  const isStudentUser = user?.profileType === "STUDENT";
  const isParentOnlyUser = useMemo(() => isParentOnly(user), [user]);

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

  const navigate = (key: string) => {
    if (!key.startsWith("/")) return;
    setDrawerOpen(false);
    router.push(key);
  };

  const toggleCollapsed = () => {
    const next = !collapsedPref;
    setCollapsedPref(next);
    localStorage.setItem(COLLAPSED_STORAGE_KEY, next ? "1" : "0");
  };

  const displayName =
    [user?.firstName, user?.lastName].filter(Boolean).join(" ") || "Account";
  const siderWidth = isPhone ? 0 : collapsed ? SIDEBAR_COLLAPSED : SIDEBAR_WIDTH;

  const collapseFooter = !isTablet ? (
    <div className="ds-sidebar-footer">
      <Tooltip title={collapsed ? "Expand menu" : undefined} placement="right">
        <Button
          type="text"
          block
          className="ds-collapse-btn"
          icon={collapsed ? <MenuUnfoldOutlined /> : <MenuFoldOutlined />}
          onClick={toggleCollapsed}
          aria-label={collapsed ? "Expand menu" : "Collapse menu"}
        >
          {collapsed ? null : "Collapse menu"}
        </Button>
      </Tooltip>
    </div>
  ) : null;

  const userMenu: MenuProps = {
    items: [
      {
        key: "who",
        disabled: true,
        className: "ds-user-menu-who",
        label: (
          <div className="py-1">
            <div className="font-medium text-[var(--ds-on-surface)]">
              {displayName}
            </div>
            <div className="text-xs text-[var(--ds-on-surface-variant)]">
              {user?.email ?? roleLabel(user)}
            </div>
          </div>
        ),
      },
      { type: "divider" },
      { key: "/dashboard/settings", icon: <SettingOutlined />, label: "Settings" },
      { key: PASSWORD_PAGE, icon: <LockOutlined />, label: "Password & sessions" },
      { type: "divider" },
      { key: "logout", icon: <LogoutOutlined />, label: "Sign out", danger: true },
    ],
    onClick: ({ key, domEvent }) => {
      domEvent.preventDefault();
      if (key === "logout") {
        void logout().finally(() => router.replace("/login"));
        return;
      }
      if (key.startsWith("/")) router.push(key);
    },
  };

  return (
    <ConfigProvider
      theme={{
        token: {
          colorPrimary: "#091426",
          borderRadius: 4,
          fontFamily:
            'var(--font-inter, "Inter"), ui-sans-serif, system-ui, sans-serif',
        },
        components: {
          Layout: {
            siderBg: "#ffffff",
            headerBg: "#ffffff",
            bodyBg: "#f7f9fb",
          },
          Button: { primaryShadow: "none" },
          Menu: {
            itemHeight: 40,
            itemMarginBlock: 2,
            itemSelectedBg: "#f1f5f9",
            itemSelectedColor: "#091426",
            itemHoverBg: "#f2f4f6",
            itemColor: "#45474c",
            groupTitleColor: "#45474c",
            collapsedWidth: SIDEBAR_COLLAPSED,
          },
        },
      }}
    >
      <Layout style={{ minHeight: "100vh" }}>
        {!isPhone ? (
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
            }}
          >
            <SidebarContent
              user={user}
              sections={sections}
              selectedKey={active.item?.key}
              collapsed={collapsed}
              onNavigate={navigate}
              footer={collapseFooter}
            />
          </Sider>
        ) : (
          <Drawer
            open={drawerOpen}
            onClose={() => setDrawerOpen(false)}
            placement="left"
            size={SIDEBAR_WIDTH}
            closable={false}
            styles={{ body: { padding: 0 } }}
            className="ds-sidebar-drawer"
          >
            <SidebarContent
              user={user}
              sections={sections}
              selectedKey={active.item?.key}
              collapsed={false}
              onNavigate={navigate}
            />
          </Drawer>
        )}

        <Layout
          style={{
            marginLeft: siderWidth,
            transition: "margin-left 0.2s ease",
            minHeight: "100vh",
          }}
        >
          <Header className="ds-workspace-header">
            <div className="ds-header-left">
              {isPhone ? (
                <Button
                  type="text"
                  icon={<MenuOutlined />}
                  onClick={() => setDrawerOpen(true)}
                  aria-label="Open menu"
                  className="ds-header-menu-btn"
                />
              ) : null}
              <nav aria-label="Breadcrumb" className="ds-breadcrumb">
                {active.section?.label ? (
                  <>
                    <span className="ds-breadcrumb__section">
                      {active.section.label}
                    </span>
                    <span className="ds-breadcrumb__sep" aria-hidden>
                      /
                    </span>
                  </>
                ) : null}
                <span className="ds-breadcrumb__page" aria-current="page">
                  {active.item?.label ?? "Dashboard"}
                </span>
              </nav>
            </div>

            <Dropdown trigger={["click"]} menu={userMenu} placement="bottomRight">
              <button type="button" className="ds-user-chip">
                <Avatar size={32} className="ds-user-chip__avatar">
                  {initials(user)}
                </Avatar>
                {!isPhone ? (
                  <span className="ds-user-chip__text">
                    <Text strong className="ds-user-chip__name">
                      {displayName}
                    </Text>
                    <span className="ds-user-chip__role">{roleLabel(user)}</span>
                  </span>
                ) : null}
                <DownOutlined className="ds-user-chip__caret" />
              </button>
            </Dropdown>
          </Header>

          <Content className="ds-page-surface">{children}</Content>
        </Layout>
      </Layout>
    </ConfigProvider>
  );
}
