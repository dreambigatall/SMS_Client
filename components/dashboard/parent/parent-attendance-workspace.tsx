"use client";

import "./parent.css";
import {
  childDisplayName,
  ParentChildPicker,
  useSelectedChild,
} from "@/components/dashboard/parent/parent-child-picker";
import {
  Badge,
  DataTable,
  DateRangeField,
  Empty,
  MetricCard,
  MetricGrid,
  Notice,
  PageHeader,
  Panel,
  SelectField,
  type DateRange,
  type MetricTone,
  type Tone,
} from "@/components/ui";
import {
  parentAttendanceQueryOptions,
  parentEnrollmentsQueryOptions,
} from "@/store/serverstate/server/parent-portal/queries";
import { CalendarOutlined } from "@ant-design/icons";
import { useQuery } from "@tanstack/react-query";
import dayjs from "dayjs";
import { useMemo, useState } from "react";

const STATUSES = ["PRESENT", "ABSENT", "LATE", "EXCUSED"] as const;

const STATUS_TONE: Record<string, Tone> = {
  PRESENT: "success",
  ABSENT: "danger",
  LATE: "warning",
  EXCUSED: "info",
};

const METRIC_TONE: Record<(typeof STATUSES)[number], MetricTone> = {
  PRESENT: "green",
  ABSENT: "red",
  LATE: "amber",
  EXCUSED: "blue",
};

function statusLabel(status: string) {
  return status.charAt(0) + status.slice(1).toLowerCase();
}

export function ParentAttendanceWorkspace() {
  const { selectedChild, selectedChildId, selectChild } = useSelectedChild();
  const [academicYearId, setAcademicYearId] = useState<string>();
  const [range, setRange] = useState<DateRange>(() => [
    dayjs().startOf("month").format("YYYY-MM-DD"),
    dayjs().format("YYYY-MM-DD"),
  ]);

  const enrollmentsQuery = useQuery(
    parentEnrollmentsQueryOptions(selectedChildId),
  );

  const enrollmentOptions = useMemo(
    () =>
      (enrollmentsQuery.data ?? []).map((enrollment) => ({
        value: enrollment.academicYearId,
        label: enrollment.academicYear?.name ?? enrollment.academicYearId,
      })),
    [enrollmentsQuery.data],
  );

  const activeYearId = academicYearId ?? enrollmentOptions[0]?.value;

  const attendanceQuery = useQuery(
    parentAttendanceQueryOptions({
      studentId: selectedChildId ?? "",
      academicYearId: activeYearId ?? "",
      dateFrom: range[0],
      dateTo: range[1],
    }),
  );

  const report = attendanceQuery.data;

  return (
    <div>
      <PageHeader
        icon={<CalendarOutlined />}
        title="Attendance"
        description={`Attendance records for ${childDisplayName(selectedChild)}.`}
        actions={
          <ParentChildPicker
            value={selectedChildId}
            onChange={selectChild}
          />
        }
      />

      {!selectedChildId ? (
        <Panel>
          <Empty description="Choose a child to see their attendance." />
        </Panel>
      ) : (
        <>
          <Panel className="mb-4">
            <div className="ui-toolbar">
              <SelectField
                label="Academic year"
                placeholder={enrollmentsQuery.isPending ? "Loading years…" : "Choose a year"}
                value={activeYearId ?? null}
                options={enrollmentOptions}
                onValueChange={(next) => setAcademicYearId(next ?? undefined)}
              />
              <DateRangeField label="Dates" value={range} onValueChange={setRange} />
            </div>
          </Panel>

          {attendanceQuery.isError ? (
            <Notice tone="danger">Attendance for these dates could not be loaded. Try again later.</Notice>
          ) : (
            <>
              <MetricGrid label="Totals for these dates" className="mb-4">
                {STATUSES.map((key) => (
                  <MetricCard
                    key={key}
                    label={statusLabel(key)}
                    value={report?.totals?.[key] ?? 0}
                    tone={METRIC_TONE[key]}
                    loading={attendanceQuery.isPending}
                  />
                ))}
              </MetricGrid>

              <Panel title="Daily records" flush>
                <DataTable
                  rowKey="id"
                  loading={attendanceQuery.isPending}
                  dataSource={report?.records ?? []}
                  emptyText="No attendance records for these dates."
                  pagination={{ pageSize: 20, hideOnSinglePage: true }}
                  columns={[
                    {
                      title: "Date",
                      dataIndex: "attendanceDate",
                      render: (value: string) => dayjs(value).format("ddd, MMM D, YYYY"),
                    },
                    {
                      title: "Status",
                      dataIndex: "attendanceStatus",
                      render: (value: string) => (
                        <Badge tone={STATUS_TONE[value] ?? "neutral"}>{statusLabel(value)}</Badge>
                      ),
                    },
                    {
                      title: "Note",
                      dataIndex: "note",
                      render: (value?: string | null) => value || "—",
                    },
                  ]}
                />
              </Panel>
            </>
          )}
        </>
      )}
    </div>
  );
}
