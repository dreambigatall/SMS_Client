"use client";

import { DashboardPageHeader } from "@/components/dashboard/page-header";
import { getApiErrorMessage } from "@/lib/api-error";
import { usePatchUser } from "@/store/serverstate/server/users/mutation";
import {
  userKeys,
  usersPendingQueryOptions,
} from "@/store/serverstate/server/users/queries";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { CheckCircleOutlined, UserOutlined } from "@ant-design/icons";
import {
  App,
  Avatar,
  Button,
  Card,
  Empty,
  Pagination,
  Space,
  Spin,
  Typography,
} from "antd";
import { useMemo, useState } from "react";

type PendingUser = {
  id: string;
  email?: string;
  firstName?: string;
  lastName?: string;
  profileType?: string;
};

export default function DashboardApprovalsPage() {
  const { message } = App.useApp();
  const qc = useQueryClient();
  const patchUser = usePatchUser();
  const [page, setPage] = useState(1);
  const pageSize = 10;

  const pendingQuery = useQuery({
    ...usersPendingQueryOptions({ page, limit: pageSize }),
  });

  const rows = useMemo(
    () => (pendingQuery.data?.data ?? []) as PendingUser[],
    [pendingQuery.data?.data],
  );

  return (
    <div>
      <DashboardPageHeader
        icon={<UserOutlined />}
        title="Pending approvals"
        description="Activate users who registered with an invite code."
      />

      {pendingQuery.isPending ? (
        <div className="flex justify-center py-16">
          <Spin size="large" tip="Loading pending users…" />
        </div>
      ) : rows.length === 0 ? (
        <Card
          variant="outlined"
          className="border-teal-900/10 bg-white/90 shadow-md shadow-teal-900/5"
        >
          <Empty
            image={Empty.PRESENTED_IMAGE_SIMPLE}
            description="No pending users right now"
          />
        </Card>
      ) : (
        <Space direction="vertical" size="middle" className="w-full">
          {rows.map((u) => (
            <Card
              key={u.id}
              variant="outlined"
              size="small"
              className="border-teal-900/10 bg-white/90 shadow-sm shadow-teal-900/5 transition-shadow hover:shadow-md"
            >
              <div className="flex flex-wrap items-center justify-between gap-4">
                <Space size="middle">
                  <Avatar size={52} className="bg-teal-600 text-base shadow-md">
                    {(u.firstName?.[0] ?? "?") + (u.lastName?.[0] ?? "")}
                  </Avatar>
                  <div>
                    <Typography.Text
                      strong
                      className="text-base text-neutral-900"
                    >
                      {u.firstName} {u.lastName}
                    </Typography.Text>
                    <br />
                    <Typography.Text type="secondary" className="text-[13px]">
                      {u.email} ·{" "}
                      <Typography.Text className="capitalize">
                        {u.profileType ?? "—"}
                      </Typography.Text>
                    </Typography.Text>
                  </div>
                </Space>
                <Button
                  type="primary"
                  icon={<CheckCircleOutlined />}
                  loading={patchUser.isPending}
                  onClick={async () => {
                    try {
                      await patchUser.mutateAsync({
                        userId: u.id,
                        body: { status: "ACTIVE" },
                      });
                      message.success("User activated.");
                      void qc.invalidateQueries({ queryKey: userKeys.all });
                    } catch (e) {
                      message.error(getApiErrorMessage(e, "Update failed."));
                    }
                  }}
                >
                  Approve
                </Button>
              </div>
            </Card>
          ))}
          <div className="flex justify-end">
            <Pagination
              current={page}
              pageSize={pageSize}
              total={pendingQuery.data?.meta?.total ?? 0}
              showSizeChanger={false}
              showTotal={(total, range) =>
                `${range[0]}-${range[1]} of ${total} pending users`
              }
              onChange={setPage}
            />
          </div>
        </Space>
      )}
    </div>
  );
}
