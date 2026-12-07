"use client";

import "./parent.css";
import {
  Badge,
  Button,
  DataTable,
  Empty,
  PageHeader,
  Panel,
  Segmented,
  toast,
} from "@/components/ui";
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
import dayjs from "dayjs";
import Link from "next/link";
import { useMemo, useState } from "react";

type AlertFilter = "all" | "unread";

export function ParentAlertsWorkspace() {
  const { selectedChild, selectedChildId, selectChild } = useSelectedChild();
  const [filter, setFilter] = useState<AlertFilter>("all");
  const markViewed = useMarkParentAlertViewed();
  const [markingId, setMarkingId] = useState<string | null>(null);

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
      <PageHeader
        icon={<BellOutlined />}
        title="Absence alerts"
        description={`Attendance alerts for ${childDisplayName(selectedChild)}.`}
        actions={
          <ParentChildPicker
            value={selectedChildId}
            onChange={selectChild}
          />
        }
      />

      {!selectedChildId ? (
        <Panel>
          <Empty description="Choose a child to see their alerts." />
        </Panel>
      ) : (
        <Panel
          title="Alerts"
          flush
          actions={
            <Segmented<AlertFilter>
              label="Show"
              value={filter}
              onValueChange={setFilter}
              options={[
                { value: "all", label: "All alerts" },
                {
                  value: "unread",
                  label: unreadCount > 0 ? `Unread (${unreadCount})` : "Unread",
                },
              ]}
            />
          }
        >
          <DataTable
            rowKey="id"
            loading={alertsQuery.isPending}
            dataSource={alertsQuery.data ?? []}
            emptyText={filter === "unread" ? "No unread absence alerts." : "No absence alerts yet."}
            pagination={{ pageSize: 10, hideOnSinglePage: true }}
            scroll={{ x: "max-content" }}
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
                  row.viewedAt ? <Badge>Seen</Badge> : <Badge tone="warning">New</Badge>,
              },
              {
                title: <span className="sr-only">Actions</span>,
                key: "action",
                align: "right",
                render: (_, row) =>
                  row.viewedAt ? null : (
                    <Button
                      size="sm"
                      disabled={markingId !== null}
                      onClick={async () => {
                        setMarkingId(row.id);
                        try {
                          await markViewed.mutateAsync(row.id);
                        } catch (error) {
                          toast.error(getApiErrorMessage(error, "Could not mark the alert as seen."));
                        } finally {
                          setMarkingId(null);
                        }
                      }}
                    >
                      {markingId === row.id ? "Marking…" : "Mark as seen"}
                    </Button>
                  ),
              },
            ]}
          />
        </Panel>
      )}

      <p className="parent-footnote">
        Alerts appear here when your child is marked absent at school. Email and SMS alerts aren&apos;t
        available yet.
        {selectedChildId ? (
          <>
            {" "}
            <Link href="/dashboard/parent/attendance" className="ui-text-link">
              See full attendance
            </Link>
          </>
        ) : null}
      </p>
    </div>
  );
}
