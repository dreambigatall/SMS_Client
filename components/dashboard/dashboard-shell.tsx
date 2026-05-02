"use client";

import {
  BellOutlined,
  DashboardOutlined,
  IdcardOutlined,
  LogoutOutlined,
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
import { Layout, Menu, Button, Typography, Space, Spin } from "antd";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import {
  useEffect,
  useMemo,
  useState,
  startTransition,
  type ReactNode,
} from "react";

const { Header, Sider, Content } = Layout;

function hasPermission(user: SessionUser | null, perm: string): boolean {
  return Boolean(user?.permissions?.includes(perm));
}

export function DashboardShell({ children }: { children: ReactNode }) {
  const router = useRouter();
  const pathname = usePathname();
  const [authState, setAuthState] = useState<"check" | "in" | "out">("check");
  const [user, setUser] = useState<SessionUser | null>(null);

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

  const menuItems = useMemo(() => {
    const u = user;
    if (!u) return [];
    const items: { key: string; icon: ReactNode; label: string }[] = [
      {
        key: "/dashboard",
        icon: <DashboardOutlined />,
        label: "Overview",
      },
    ];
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
    }
    if (hasPermission(u, PERMISSIONS.VIEW_STUDENTS)) {
      items.push({
        key: "/dashboard/students",
        icon: <IdcardOutlined />,
        label: "Students",
      });
    }
    items.push({
      key: "/dashboard/settings",
      icon: <SettingOutlined />,
      label: "Settings",
    });
    return items;
  }, [user]);

  const selectedKey =
    menuItems.find((i) => pathname === i.key)?.key ??
    (pathname?.startsWith("/dashboard") ? pathname : "/dashboard");

  if (authState === "check") {
    return (
      <div className="flex min-h-screen items-center justify-center bg-[linear-gradient(160deg,#f8fafc_0%,#f0fdfa_45%,#ecfdf5_100%)]">
        <div className="rounded-2xl border border-teal-900/10 bg-white/90 px-10 py-8 shadow-lg shadow-teal-900/10 backdrop-blur-sm">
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

  return (
    <Layout className="min-h-screen bg-neutral-100/80">
      <Sider
        breakpoint="lg"
        collapsedWidth={0}
        theme="light"
        width={260}
        className="!flex !flex-col border-r border-teal-900/10 !bg-white/95 shadow-sm shadow-teal-900/5 backdrop-blur-sm"
      >
        <div className="flex h-14 shrink-0 items-center border-b border-teal-900/10 bg-gradient-to-r from-teal-50/80 to-white px-4">
          <Link
            href="/"
            className="font-semibold tracking-tight text-teal-900 transition-opacity hover:opacity-80"
          >
            {BRAND_NAME}
          </Link>
        </div>
        <div className="min-h-0 flex-1 overflow-y-auto">
          <Menu
            mode="inline"
            selectedKeys={[selectedKey]}
            items={menuItems.map((i) => ({
              key: i.key,
              icon: i.icon,
              label: i.label,
              onClick: () => router.push(i.key),
            }))}
            style={{ borderInlineEnd: "none" }}
          />
        </div>
        <div className="shrink-0 border-t border-teal-900/10 bg-teal-50/30 p-3">
          <Space direction="vertical" size="small" className="w-full">
            <Typography.Text ellipsis className="block text-sm">
              {user?.firstName} {user?.lastName}
            </Typography.Text>
            <Typography.Text
              type="secondary"
              className="block text-xs capitalize"
            >
              {user?.profileType ?? "Staff"}
            </Typography.Text>
            <Button
              icon={<LogoutOutlined />}
              block
              onClick={() => {
                clearFullAuth();
                router.replace("/login");
              }}
            >
              Sign out
            </Button>
          </Space>
        </div>
      </Sider>
      <Layout className="!bg-transparent">
        <Header
          className="flex items-center justify-between border-b border-teal-900/10 bg-white/85 px-4 backdrop-blur-md md:px-6"
          style={{ height: 56, lineHeight: "56px", paddingInline: 24 }}
        >
          <Typography.Title level={5} className="!m-0 !font-semibold !text-neutral-800">
            {menuItems.find((i) => i.key === selectedKey)?.label ?? "Dashboard"}
          </Typography.Title>
          <Button
            type="text"
            className="text-neutral-500 hover:!text-teal-800"
            icon={<BellOutlined />}
            aria-label="Notifications"
          />
        </Header>
        <Content className="m-4 overflow-hidden rounded-2xl border border-teal-900/5 bg-[linear-gradient(160deg,#f8fafc_0%,#f0fdfa_45%,#ecfdf5_100%)] p-5 shadow-md shadow-teal-900/5 md:m-6 md:p-8">
          {children}
        </Content>
      </Layout>
    </Layout>
  );
}
