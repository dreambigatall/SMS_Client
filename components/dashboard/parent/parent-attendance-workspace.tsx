"use client";

import { DashboardPageHeader } from "@/components/dashboard/page-header";
import {
  childDisplayName,
  ParentChildPicker,
  useSelectedChild,
} from "@/components/dashboard/parent/parent-child-picker";
import {
  parentAttendanceQueryOptions,
  parentEnrollmentsQueryOptions,
} from "@/store/serverstate/server/parent-portal/queries";
import { CalendarOutlined } from "@ant-design/icons";
import { useQuery } from "@tanstack/react-query";
import { Card, DatePicker, Empty, Select, Space, Statistic, Table, Tag } from "antd";
import dayjs, { type Dayjs } from "dayjs";
import { useMemo, useState } from "react";

const { RangePicker } = DatePicker;

function statusColor(status: string) {
  if (status === "PRESENT") return "success";
  if (status === "ABSENT") return "error";
  if (status === "LATE") return "warning";
  return "default";
}

export function ParentAttendanceWorkspace() {
  const { selectedChild, selectedChildId, selectChild } = useSelectedChild();
  const [academicYearId, setAcademicYearId] = useState<string>();
  const [range, setRange] = useState<[Dayjs, Dayjs]>([
    dayjs().startOf("month"),
    dayjs(),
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
      dateFrom: range[0].format("YYYY-MM-DD"),
      dateTo: range[1].format("YYYY-MM-DD"),
    }),
  );

  const report = attendanceQuery.data;

  return (
    <div>
      <DashboardPageHeader
        icon={<CalendarOutlined />}
        title="Attendance"
        description={`Attendance records for ${childDisplayName(selectedChild)}.`}
        extra={
          <ParentChildPicker
            value={selectedChildId}
            onChange={selectChild}
          />
        }
      />

      <Card className="mb-4">
        <Space wrap size="middle">
          <Select
            placeholder="Academic year"
            style={{ minWidth: 200 }}
            loading={enrollmentsQuery.isPending}
            value={activeYearId}
            options={enrollmentOptions}
            onChange={setAcademicYearId}
          />
          <RangePicker
            value={range}
            onChange={(values) => {
              if (values?.[0] && values[1]) setRange([values[0], values[1]]);
            }}
          />
        </Space>
      </Card>

      {!selectedChildId ? (
        <Empty description="Select a child to view attendance." />
      ) : attendanceQuery.isError ? (
        <Empty description="Could not load attendance for this period." />
      ) : (
        <>
          <div className="mb-4 grid gap-4 md:grid-cols-4">
            {(["PRESENT", "ABSENT", "LATE", "EXCUSED"] as const).map((key) => (
              <Card key={key}>
                <Statistic
                  title={key.charAt(0) + key.slice(1).toLowerCase()}
                  value={report?.totals?.[key] ?? 0}
                  loading={attendanceQuery.isPending}
                />
              </Card>
            ))}
          </div>

          <Card title="Daily records">
            <Table
              rowKey="id"
              loading={attendanceQuery.isPending}
              dataSource={report?.records ?? []}
              pagination={{ pageSize: 20 }}
              columns={[
                {
                  title: "Date",
                  dataIndex: "attendanceDate",
                  render: (value: string) => dayjs(value).format("MMM D, YYYY"),
                },
                {
                  title: "Status",
                  dataIndex: "attendanceStatus",
                  render: (value: string) => (
                    <Tag color={statusColor(value)}>{value}</Tag>
                  ),
                },
                {
                  title: "Note",
                  dataIndex: "note",
                  render: (value?: string | null) => value || "—",
                },
              ]}
            />
          </Card>
        </>
      )}
    </div>
  );
}
