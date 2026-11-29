"use client";

import { DashboardPageHeader } from "@/components/dashboard/page-header";
import {
  childDisplayName,
  ParentChildPicker,
  useSelectedChild,
} from "@/components/dashboard/parent/parent-child-picker";
import { getApiErrorMessage } from "@/lib/api-error";
import { useMarkParentAlertViewed } from "@/store/serverstate/server/parent-portal/mutation";
import { parentAlertsQueryOptions } from "@/store/serverstate/server/parent-portal/queries";
import { BellOutlined } from "@ant-design/icons";
import { useQuery } from "@tanstack/react-query";
import { App, Badge, Button, Card, Empty, Segmented, Table, Tag } from "antd";
import dayjs from "dayjs";
import Link from "next/link";
import { useMemo, useState } from "react";

type AlertFilter = "all" | "unread";

export function ParentAlertsWorkspace() {
  const { message } = App.useApp();
  const { selectedChild, selectedChildId, selectChild } = useSelectedChild();
  const [filter, setFilter] = useState<AlertFilter>("all");
  const markViewed = useMarkParentAlertViewed();

  const alertsQuery = useQuery(
    parentAlertsQueryOptions({
      studentId: selectedChildId,
      unreadOnly: filter === "unread",
      limit: 50,
    }),
  );

  const unreadCount = useMemo(
    () => (alertsQuery.data ?? []).filter((alert) => !alert.viewedAt).length,
    [alertsQuery.data],
  );

  return (
    <div>
      <DashboardPageHeader
        icon={<BellOutlined />}
        title="Absence alerts"
        description={`Attendance alerts for ${childDisplayName(selectedChild)}.`}
        extra={
          <ParentChildPicker
            value={selectedChildId}
            onChange={selectChild}
          />
        }
      />

      <Card className="mb-4">
        <Segmented
          value={filter}
          onChange={(value) => setFilter(value as AlertFilter)}
          options={[
            { label: "All alerts", value: "all" },
            {
              label: (
                <span>
                  Unread{" "}
                  {unreadCount > 0 ? (
                    <Badge count={unreadCount} size="small" />
                  ) : null}
                </span>
              ),
              value: "unread",
            },
          ]}
        />
      </Card>

      {!selectedChildId ? (
        <Empty description="Select a child to view alerts." />
      ) : (
        <Card>
          <Table
            rowKey="id"
            loading={alertsQuery.isPending}
            dataSource={alertsQuery.data ?? []}
            locale={{
              emptyText:
                filter === "unread"
                  ? "No unread absence alerts."
                  : "No absence alerts yet.",
            }}
            pagination={{ pageSize: 10 }}
            columns={[
              {
                title: "Date",
                dataIndex: "attendanceDate",
                render: (value?: string | null) =>
                  value ? dayjs(value).format("MMM D, YYYY") : "—",
              },
              {
                title: "Section",
                dataIndex: "sectionName",
                render: (value?: string | null) => value ?? "—",
              },
              {
                title: "Note",
                dataIndex: "note",
                render: (value?: string | null) => value || "—",
              },
              {
                title: "Status",
                key: "status",
                render: (_, row) =>
                  row.viewedAt ? (
                    <Tag>Seen</Tag>
                  ) : (
                    <Tag color="orange">New</Tag>
                  ),
              },
              {
                title: "Action",
                align: "right",
                render: (_, row) => (
                  <Button
                    size="small"
                    disabled={Boolean(row.viewedAt) || markViewed.isPending}
                    onClick={async () => {
                      try {
                        await markViewed.mutateAsync(row.id);
                      } catch (error) {
                        message.error(
                          getApiErrorMessage(error, "Could not mark alert."),
                        );
                      }
                    }}
                  >
                    Mark seen
                  </Button>
                ),
              },
            ]}
          />
        </Card>
      )}

      <p className="mt-4 text-sm text-neutral-500">
        Email and SMS notifications are not enabled yet. Alerts appear here when
        a child is marked absent in school attendance.
        {selectedChildId ? (
          <>
            {" "}
            <Link href="/dashboard/parent/attendance">View full attendance</Link>
          </>
        ) : null}
      </p>
    </div>
  );
}
