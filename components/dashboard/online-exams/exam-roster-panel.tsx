"use client";

import { getApiErrorMessage } from "@/lib/api-error";
import { useSetAccommodation } from "@/store/serverstate/server/online-exams/mutation";
import { onlineExamRosterQueryOptions } from "@/store/serverstate/server/online-exams/queries";
import type {
  OnlineExamSummary,
  RosterRow,
} from "@/store/serverstate/server/online-exams/types";
import { useQuery } from "@tanstack/react-query";
import {
  App,
  Button,
  Empty,
  Input,
  InputNumber,
  Popover,
  Space,
  Table,
  Tag,
  Typography,
} from "antd";
import { useState } from "react";

function ExtraTimeEditor({
  examId,
  row,
}: {
  examId: string;
  row: RosterRow;
}) {
  const { message } = App.useApp();
  const setAccommodation = useSetAccommodation();
  const [open, setOpen] = useState(false);
  const [minutes, setMinutes] = useState<number>(row.extraMinutes || 15);
  const [note, setNote] = useState(row.accommodationNote ?? "");

  const save = async (extraMinutes: number) => {
    try {
      await setAccommodation.mutateAsync({
        examId,
        studentId: row.student.id,
        extraMinutes,
        note: note || undefined,
      });
      message.success(extraMinutes ? "Extra time saved." : "Extra time removed.");
      setOpen(false);
    } catch (e) {
      message.error(getApiErrorMessage(e, "Could not save extra time."));
    }
  };

  return (
    <Popover
      open={open}
      onOpenChange={setOpen}
      trigger="click"
      title="Extra time for this exam"
      content={
        <Space direction="vertical" style={{ width: 240 }}>
          <InputNumber
            min={1}
            max={600}
            value={minutes}
            onChange={(v) => setMinutes(Number(v ?? 1))}
            addonAfter="minutes"
            className="!w-full"
          />
          <Input
            placeholder="Reason (optional)"
            maxLength={255}
            value={note}
            onChange={(e) => setNote(e.target.value)}
          />
          <Typography.Text type="secondary" className="text-xs">
            Applies when the student starts. For someone already writing, use
            &quot;Extend time&quot; on the Results tab.
          </Typography.Text>
          <Space>
            <Button
              type="primary"
              size="small"
              loading={setAccommodation.isPending}
              onClick={() => save(minutes)}
            >
              Save
            </Button>
            {row.extraMinutes ? (
              <Button
                size="small"
                danger
                loading={setAccommodation.isPending}
                onClick={() => save(0)}
              >
                Remove
              </Button>
            ) : null}
          </Space>
        </Space>
      }
    >
      <Button size="small" type={row.extraMinutes ? "default" : "link"}>
        {row.extraMinutes ? `+${row.extraMinutes} min` : "Add extra time"}
      </Button>
    </Popover>
  );
}

/** Everyone assigned to the exam, with extra time and progress. */
export function ExamRosterPanel({ exam }: { exam: OnlineExamSummary }) {
  const rosterQuery = useQuery(onlineExamRosterQueryOptions(exam.id));
  const sectionLabel = (id: string) => {
    const s = exam.sections.find((x) => x.id === id);
    return s ? [s.classLevel, s.stream, s.name].filter(Boolean).join(" ") : "—";
  };
  const rows = rosterQuery.data ?? [];
  const notStarted = rows.filter((r) => r.attemptsUsed === 0).length;

  return (
    <div className="space-y-3">
      <Typography.Text type="secondary">
        {rows.length} student(s) assigned · {notStarted} not started yet
      </Typography.Text>
      <Table<RosterRow>
        rowKey={(r) => r.student.id}
        size="middle"
        loading={rosterQuery.isPending}
        dataSource={rows}
        scroll={{ x: "max-content" }}
        locale={{
          emptyText: <Empty description="No students are enrolled in these classes" />,
        }}
        columns={[
          {
            title: "Student",
            key: "student",
            render: (_, r) => (
              <div>
                <div className="font-medium">
                  {`${r.student.firstName ?? ""} ${r.student.lastName ?? ""}`.trim()}
                </div>
                <Typography.Text type="secondary" className="text-xs">
                  {r.student.admissionNumber}
                </Typography.Text>
              </div>
            ),
          },
          {
            title: "Class",
            dataIndex: "sectionId",
            render: (id: string) => sectionLabel(id),
          },
          {
            title: "Progress",
            key: "progress",
            render: (_, r) =>
              r.inProgress ? (
                <Tag color="blue">Writing now</Tag>
              ) : r.attemptsUsed ? (
                <Space size={4}>
                  <Tag color="green">
                    {r.attemptsUsed} attempt{r.attemptsUsed > 1 ? "s" : ""}
                  </Tag>
                  {r.needsManualGrading ? <Tag color="gold">Needs marking</Tag> : null}
                </Space>
              ) : (
                <Tag>Not started</Tag>
              ),
          },
          {
            title: "Best score",
            dataIndex: "bestScore",
            render: (v: number | null) =>
              v === null ? "—" : `${v} / ${exam.totalPoints}`,
          },
          {
            title: "Extra time",
            key: "extra",
            render: (_, r) => <ExtraTimeEditor examId={exam.id} row={r} />,
          },
        ]}
      />
    </div>
  );
}
