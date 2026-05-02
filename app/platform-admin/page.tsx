"use client";

import { BRAND_NAME } from "@/lib/constants";
import { getApiErrorMessage } from "@/lib/api-error";
import { schoolKeys } from "@/store/serverstate/server/school/queries";
import { usePatchSchoolStatus } from "@/store/serverstate/server/school/mutation";
import { schoolsListQueryOptions } from "@/store/serverstate/server/school/queries";
import {
  setPlatformAdminSessionKey,
  getPlatformAdminHeaders,
} from "@/store/uistate/platform-admin";
import {
  ArrowLeftOutlined,
  BankOutlined,
  CheckCircleOutlined,
  LockOutlined,
  ReloadOutlined,
  SafetyCertificateOutlined,
} from "@ant-design/icons";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import {
  App,
  Button,
  Card,
  Empty,
  Input,
  Layout,
  Space,
  Table,
  Tag,
  Typography,
} from "antd";
import Link from "next/link";
import { useEffect, useMemo, useState, startTransition } from "react";

const { Header, Content, Footer } = Layout;

type SchoolRow = {
  id: string;
  schoolName?: string;
  name?: string;
  schoolCode?: string;
  contactEmail?: string;
  status?: string;
};

export default function PlatformAdminPage() {
  const { message } = App.useApp();
  const qc = useQueryClient();
  const [adminKeyInput, setAdminKeyInput] = useState("");
  const [authenticated, setAuthenticated] = useState(false);
  const patchStatus = usePatchSchoolStatus();

  useEffect(() => {
    if (!getPlatformAdminHeaders()) return;
    startTransition(() => {
      setAuthenticated(true);
    });
  }, []);

  const { data: schools, isFetching, refetch } = useQuery({
    ...schoolsListQueryOptions(),
    enabled: authenticated && Boolean(getPlatformAdminHeaders()),
  });

  const handleAuthenticate = () => {
    if (!adminKeyInput.trim()) {
      message.error("Enter the platform admin key.");
      return;
    }
    setPlatformAdminSessionKey(adminKeyInput.trim());
    setAuthenticated(true);
    void qc.invalidateQueries({ queryKey: schoolKeys.all });
  };

  const list = useMemo(
    () => (Array.isArray(schools) ? schools : []) as SchoolRow[],
    [schools],
  );

  const pendingCount = useMemo(
    () => list.filter((s) => s.status === "PENDING").length,
    [list],
  );

  const statusTag = (s?: string) => {
    if (s === "ACTIVE") return <Tag color="success">{s}</Tag>;
    if (s === "PENDING") return <Tag color="warning">{s}</Tag>;
    if (!s) return <Typography.Text type="secondary">—</Typography.Text>;
    return <Tag>{s}</Tag>;
  };

  return (
    <Layout className="min-h-screen bg-[linear-gradient(160deg,#f8fafc_0%,#f0fdfa_45%,#ecfdf5_100%)]">
      <Header className="sticky top-0 z-10 flex h-14 items-center justify-between border-b border-teal-900/10 bg-white/85 px-4 backdrop-blur-md md:px-6">
        <Link
          href="/"
          className="flex items-center gap-2 text-base font-semibold text-teal-900 transition-opacity hover:opacity-80"
        >
          <ArrowLeftOutlined className="text-teal-700" />
          {BRAND_NAME}
        </Link>
      </Header>

      <Content className="px-4 pb-16 pt-8 md:px-8 md:pt-12">
        <div className="mx-auto max-w-5xl">
          <div className="mb-8 flex flex-col gap-3 md:mb-10 md:flex-row md:items-end md:justify-between">
            <div>
              <Space align="start" size={12}>
                <span className="mt-0.5 flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-teal-600 text-xl text-white shadow-md shadow-teal-900/15">
                  <SafetyCertificateOutlined />
                </span>
                <div>
                  <Typography.Title level={2} className="!mb-1 !text-2xl md:!text-3xl">
                    Platform admin
                  </Typography.Title>
                  <Typography.Paragraph
                    type="secondary"
                    className="!mb-0 max-w-xl text-[15px] leading-relaxed"
                  >
                    Approve schools using the same{" "}
                    <Typography.Text code className="text-[13px]">
                      x-platform-admin-key
                    </Typography.Text>{" "}
                    your API expects, or set{" "}
                    <Typography.Text code className="text-[13px]">
                      NEXT_PUBLIC_PLATFORM_ADMIN_KEY
                    </Typography.Text>{" "}
                    in <Typography.Text code>.env</Typography.Text>.
                  </Typography.Paragraph>
                </div>
              </Space>
            </div>
          </div>

          {!authenticated ? (
            <Card
              variant="outlined"
              className="max-w-md shadow-md shadow-teal-900/5 transition-shadow duration-300 hover:shadow-lg hover:shadow-teal-900/10"
              styles={{
                header: { borderBottom: "none", paddingBottom: 0 },
                body: { paddingTop: 16 },
              }}
              title={
                <Space size={8}>
                  <LockOutlined className="text-teal-700" />
                  <span>Authenticate</span>
                </Space>
              }
            >
              <Space direction="vertical" className="w-full" size="middle">
                <Input.Password
                  size="large"
                  prefix={<LockOutlined className="text-neutral-400" />}
                  placeholder="Platform admin key"
                  value={adminKeyInput}
                  onChange={(e) => setAdminKeyInput(e.target.value)}
                  onPressEnter={handleAuthenticate}
                />
                <Button
                  type="primary"
                  size="large"
                  block
                  onClick={handleAuthenticate}
                >
                  Continue
                </Button>
              </Space>
            </Card>
          ) : (
            <Space direction="vertical" className="w-full" size="large">
              <div className="flex flex-wrap items-center gap-3">
                <Card
                  size="small"
                  variant="outlined"
                  className="min-w-[140px] border-teal-200/80 bg-white/90 shadow-sm"
                  styles={{ body: { padding: "12px 16px" } }}
                >
                  <Typography.Text type="secondary" className="text-xs uppercase tracking-wide">
                    Schools
                  </Typography.Text>
                  <div className="text-2xl font-semibold tabular-nums text-teal-900">
                    {list.length}
                  </div>
                </Card>
                <Card
                  size="small"
                  variant="outlined"
                  className="min-w-[140px] border-amber-200/80 bg-amber-50/80 shadow-sm"
                  styles={{ body: { padding: "12px 16px" } }}
                >
                  <Typography.Text type="secondary" className="text-xs uppercase tracking-wide">
                    Pending
                  </Typography.Text>
                  <div className="text-2xl font-semibold tabular-nums text-amber-900">
                    {pendingCount}
                  </div>
                </Card>
              </div>

              <Card
                variant="outlined"
                className="overflow-hidden shadow-md shadow-teal-900/5"
                title={
                  <Space>
                    <BankOutlined className="text-teal-700" />
                    <span>Registered schools</span>
                  </Space>
                }
                extra={
                  <Button
                    icon={<ReloadOutlined />}
                    onClick={() => void refetch()}
                    loading={isFetching}
                  >
                    Refresh
                  </Button>
                }
                styles={{ body: { padding: 0 } }}
              >
                <Table<SchoolRow>
                  rowKey="id"
                  loading={isFetching}
                  dataSource={list}
                  pagination={false}
                  size="middle"
                  scroll={{ x: "max-content" }}
                  locale={{
                    emptyText: (
                      <Empty
                        image={Empty.PRESENTED_IMAGE_SIMPLE}
                        description="No schools registered yet"
                      />
                    ),
                  }}
                  columns={[
                    {
                      title: "School",
                      dataIndex: "schoolName",
                      ellipsis: true,
                      render: (_, row) => (
                        <span className="font-medium text-neutral-900">
                          {row.schoolName ?? row.name ?? "—"}
                        </span>
                      ),
                    },
                    {
                      title: "Code",
                      dataIndex: "schoolCode",
                      ellipsis: true,
                      render: (code: string | undefined) =>
                        code ? (
                          <Typography.Text code className="text-[13px]">
                            {code}
                          </Typography.Text>
                        ) : (
                          <Typography.Text type="secondary">—</Typography.Text>
                        ),
                    },
                    {
                      title: "Email",
                      dataIndex: "contactEmail",
                      ellipsis: true,
                      render: (email: string | undefined) =>
                        email ?? <Typography.Text type="secondary">—</Typography.Text>,
                    },
                    {
                      title: "Status",
                      dataIndex: "status",
                      width: 120,
                      render: (_: unknown, row: SchoolRow) => statusTag(row.status),
                    },
                    {
                      title: "Action",
                      key: "action",
                      width: 140,
                      fixed: "right" as const,
                      render: (_, row) =>
                        row.status === "PENDING" ? (
                          <Button
                            type="primary"
                            size="small"
                            icon={<CheckCircleOutlined />}
                            onClick={async () => {
                              try {
                                await patchStatus.mutateAsync({
                                  schoolId: row.id,
                                  body: { status: "ACTIVE" },
                                });
                                message.success("School approved.");
                                void refetch();
                              } catch (e) {
                                message.error(
                                  getApiErrorMessage(e, "Approval failed."),
                                );
                              }
                            }}
                          >
                            Approve
                          </Button>
                        ) : (
                          <Typography.Text type="secondary" className="text-xs">
                            —
                          </Typography.Text>
                        ),
                    },
                  ]}
                />
              </Card>
            </Space>
          )}
        </div>
      </Content>

      <Footer className="border-t border-teal-900/10 bg-white/60 py-4 text-center text-sm text-neutral-500 backdrop-blur-sm">
        <Typography.Text type="secondary">
          Restricted area ·{" "}
          <Link href="/" className="text-teal-700 hover:text-teal-800">
            Back to site
          </Link>
        </Typography.Text>
      </Footer>
    </Layout>
  );
}
