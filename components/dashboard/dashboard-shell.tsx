"use client";

import {
  BellOutlined,
  DashboardOutlined,
  DownOutlined,
  IdcardOutlined,
  LeftOutlined,
  RightOutlined,
  SafetyCertificateOutlined,
  SettingOutlined,
  UserAddOutlined,
  UserOutlined,
} from "@ant-design/icons";
import { BRAND_NAME, PERMISSIONS } from "@/lib/constants";
import type { SessionUser } from "@/lib/session-user";
import { clearFullAuth } from "@/store/uistate/auth-logout";
import { getAccessToken } from "@/store/uistate/auth-session";
import { getSessionUser } from "@/store/uistate/user-session";
import type { MenuProps } from "antd";
import {
  Avatar,
  Badge,
  Button,
  ConfigProvider,
  Dropdown,
  Layout,
  Menu,
  Spin,
  Typography,
} from "antd";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import {
  startTransition,
  useEffect,
  useMemo,
  useState,
  type ReactNode,
} from "react";

const { Header, Sider, Content } = Layout;
const { Text } = Typography;

function hasPermission(user: SessionUser | null, perm: string): boolean {
  return Boolean(user?.permissions?.includes(perm));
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

  useEffect(() => {
    const t = getAccessToken();
    const u = getSessionUser();
    const ok = Boolean(t && u);
    if (!ok) {
      clearFullAuth();
      startTransition(() => {
        setAuthState("out");
      });
      const next = encodeURIComponent(pathname || "/dashboard");
      router.replace(`/login?next=${next}`);
      return;
    }
    startTransition(() => {
      setUser(u);
      setAuthState("in");
    });
  }, [pathname, router]);

  const flatRouteKeys = useMemo(() => {
    const keys: string[] = ["/dashboard"];
    if (!user) return keys;
    if (hasPermission(user, PERMISSIONS.MANAGE_ROLES)) keys.push("/dashboard/roles");
    if (hasPermission(user, PERMISSIONS.GENERATE_INVITE_CODES))
      keys.push("/dashboard/invites");
    if (hasPermission(user, PERMISSIONS.APPROVE_USERS)) keys.push("/dashboard/approvals");
    if (hasPermission(user, PERMISSIONS.VIEW_STUDENTS)) keys.push("/dashboard/students");
    keys.push("/dashboard/settings");
    return keys;
  }, [user]);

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

  const menuItems: MenuProps["items"] = useMemo(() => {
    const u = user;
    if (!u) return [];
    const overviewChildren: NonNullable<MenuProps["items"]> = [
      {
        key: "/dashboard",
        icon: <DashboardOutlined />,
        label: "Dashboard",
      },
    ];

    const accessChildren: NonNullable<MenuProps["items"]> = [];
    if (hasPermission(u, PERMISSIONS.MANAGE_ROLES)) {
      accessChildren.push({
        key: "/dashboard/roles",
        icon: <SafetyCertificateOutlined />,
        label: "Roles & permissions",
      });
    }
    if (hasPermission(u, PERMISSIONS.GENERATE_INVITE_CODES)) {
      accessChildren.push({
        key: "/dashboard/invites",
        icon: <UserAddOutlined />,
        label: "Invite codes",
      });
    }
    if (hasPermission(u, PERMISSIONS.APPROVE_USERS)) {
      accessChildren.push({
        key: "/dashboard/approvals",
        icon: <UserOutlined />,
        label: "Approvals",
      });
    }

    const peopleChildren: NonNullable<MenuProps["items"]> = [];
    if (hasPermission(u, PERMISSIONS.VIEW_STUDENTS)) {
      peopleChildren.push({
        key: "/dashboard/students",
        icon: <IdcardOutlined />,
        label: "Students",
      });
    }

    const groups: MenuProps["items"] = [
      { type: "group", label: "Overview", children: overviewChildren },
    ];
    if (accessChildren.length > 0) {
      groups.push({ type: "group", label: "Access", children: accessChildren });
    }
    if (peopleChildren.length > 0) {
      groups.push({ type: "group", label: "People", children: peopleChildren });
    }
    groups.push({
      type: "group",
      label: "Workspace",
      children: [
        {
          key: "/dashboard/settings",
          icon: <SettingOutlined />,
          label: "Settings",
        },
      ],
    });
    return groups;
  }, [user]);

  if (authState === "check") {
    return (
      <div className="flex min-h-screen items-center justify-center bg-[#fafbfc]">
        <div className="rounded-2xl border border-neutral-200 bg-white px-10 py-8 shadow-sm">
          <div className="flex flex-col items-center gap-3">
            <Spin size="large" />
            <Typography.Text type="secondary">Checking session…</Typography.Text>
          </div>
        </div>
      </div>
    );
  }

  if (authState === "out") {
    return null;
  }

  const displayName = [user?.firstName, user?.lastName].filter(Boolean).join(" ") || "Account";
  const roleLabel = titleCaseWords(String(user?.profileType ?? "Staff")).toUpperCase();

  return (
    <ConfigProvider
      theme={{
        components: {
          Menu: {
            itemSelectedBg: "#e6f4ff",
            itemSelectedColor: "#1677ff",
            itemColor: "#5c6b79",
            itemHoverColor: "#1677ff",
            groupTitleColor: "#a0aec0",
          },
          Layout: {
            siderBg: "#f8fafd",
            headerBg: "#ffffff",
          },
        },
      }}
    >
      <Layout style={{ minHeight: "100vh" }}>
        <Sider
          trigger={null}
          collapsible
          collapsed={collapsed}
          width={250}
          collapsedWidth={80}
          theme="light"
          style={{
            overflow: "auto",
            height: "100vh",
            position: "fixed",
            left: 0,
            top: 0,
            bottom: 0,
            borderRight: "1px solid #f0f0f0",
            paddingTop: 24,
            zIndex: 100,
          }}
        >
          <div
            style={{
              display: "flex",
              alignItems: "center",
              padding: collapsed ? "0 24px" : "0 28px",
              marginBottom: 40,
              gap: 12,
              overflow: "hidden",
              whiteSpace: "nowrap",
            }}
          >
            <Link href="/" style={{ display: "flex", alignItems: "center", gap: 12, minWidth: 0 }}>
              <div
                style={{
                  minWidth: 32,
                  height: 32,
                  display: "flex",
                  alignItems: "center",
                  justifyContent: "center",
                  fontSize: 24,
                }}
              >
                👋
              </div>
              {!collapsed && (
                <div style={{ display: "flex", flexDirection: "column", lineHeight: 1.2, minWidth: 0 }}>
                  <Text strong style={{ color: "#1c3177", fontSize: 16 }} ellipsis>
                    {BRAND_NAME}
                  </Text>
                  <Text strong style={{ color: "#1c3177", fontSize: 16 }}>
                    Workspace
                  </Text>
                </div>
              )}
            </Link>
          </div>

          <Menu
            mode="inline"
            selectedKeys={[selectedKey]}
            items={menuItems}
            style={{ borderRight: 0, background: "transparent" }}
            onClick={({ key }) => {
              if (key.startsWith("/")) router.push(key);
            }}
          />
        </Sider>

        <Layout
          style={{
            marginLeft: collapsed ? 80 : 250,
            transition: "margin-left 0.2s ease",
          }}
        >
          <Header
            style={{
              padding: "0 32px 0 24px",
              display: "flex",
              alignItems: "center",
              justifyContent: "space-between",
              borderBottom: "1px solid #f0f0f0",
              height: 72,
              lineHeight: "72px",
              position: "sticky",
              top: 0,
              zIndex: 99,
            }}
          >
            <div style={{ display: "flex", alignItems: "center" }}>
              <Button
                type="primary"
                shape="circle"
                icon={collapsed ? <RightOutlined /> : <LeftOutlined />}
                onClick={() => setCollapsed((c) => !c)}
                style={{
                  background: "#1c3177",
                  border: "none",
                  boxShadow: "none",
                  display: "flex",
                  alignItems: "center",
                  justifyContent: "center",
                }}
              />
            </div>

            <div style={{ display: "flex", alignItems: "center", gap: 32 }}>
              <Badge count={0} size="small" showZero={false}>
                <BellOutlined style={{ fontSize: 20, cursor: "pointer", color: "#5c6b79" }} />
              </Badge>

              <Dropdown
                trigger={["click"]}
                menu={{
                  items: [
                    { key: "profile", label: "My profile" },
                    { key: "settings", label: "Settings" },
                    { type: "divider" },
                    { key: "logout", label: "Log out", danger: true },
                  ],
                  onClick: ({ key, domEvent }) => {
                    domEvent.preventDefault();
                    if (key === "profile" || key === "settings") {
                      router.push("/dashboard/settings");
                      return;
                    }
                    if (key === "logout") {
                      clearFullAuth();
                      router.replace("/login");
                    }
                  },
                }}
              >
                <div
                  style={{
                    display: "flex",
                    alignItems: "center",
                    background: "#f4f6f8",
                    padding: "6px 16px 6px 6px",
                    borderRadius: 32,
                    cursor: "pointer",
                    gap: 12,
                    border: "1px solid #edf2f7",
                    transition: "background 0.2s",
                  }}
                >
                  <Avatar size={32} style={{ backgroundColor: "#cbd5e1" }} icon={<UserOutlined />} />
                  <div style={{ display: "flex", flexDirection: "column", lineHeight: 1.2 }}>
                    <Text strong style={{ fontSize: 13, color: "#1a202c" }}>
                      {displayName}
                    </Text>
                    <Text
                      type="secondary"
                      style={{ fontSize: 10, fontWeight: 600, letterSpacing: "0.5px" }}
                    >
                      {roleLabel}
                    </Text>
                  </div>
                  <DownOutlined style={{ fontSize: 10, color: "#a0aec0", marginLeft: 4 }} />
                </div>
              </Dropdown>
            </div>
          </Header>

          <Content
            style={{
              padding: 32,
              background: "#fafbfc",
              minHeight: "calc(100vh - 72px)",
            }}
          >
            {children}
          </Content>
        </Layout>
      </Layout>
    </ConfigProvider>
  );
}
