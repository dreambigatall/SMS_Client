"use client";

import { DashboardPageHeader } from "@/components/dashboard/page-header";
import { getApiErrorMessage } from "@/lib/api-error";
import { academicYearsQueryOptions } from "@/store/serverstate/server/academics/queries";
import { useCreateOnlineExam } from "@/store/serverstate/server/online-exams/mutation";
import { onlineExamsQueryOptions } from "@/store/serverstate/server/online-exams/queries";
import {
  EXAM_STATUS_COLORS,
  type OnlineExamStatus,
  type OnlineExamSummary,
} from "@/store/serverstate/server/online-exams/types";
import { FormOutlined, PlusOutlined } from "@ant-design/icons";
import { useQuery } from "@tanstack/react-query";
import {
  App,
  Button,
  Card,
  Empty,
  Form,
  Modal,
  Select,
  Space,
  Table,
  Tag,
  Typography,
} from "antd";
import dayjs from "dayjs";
import { useRouter } from "next/navigation";
import { useMemo, useState } from "react";
import {
  OnlineExamFormFields,
  type OnlineExamFormValues,
} from "./online-exam-form-fields";

export function formatWindow(opensAt: string, closesAt: string) {
  const o = dayjs(opensAt);
  const c = dayjs(closesAt);
  return o.isSame(c, "day")
    ? `${o.format("MMM D, HH:mm")} – ${c.format("HH:mm")}`
    : `${o.format("MMM D, HH:mm")} – ${c.format("MMM D, HH:mm")}`;
}

export function OnlineExamsWorkspace() {
  const { message } = App.useApp();
  const router = useRouter();
  const [form] = Form.useForm<OnlineExamFormValues>();
  const [createOpen, setCreateOpen] = useState(false);
  const [initialValues, setInitialValues] =
    useState<Partial<OnlineExamFormValues>>();
  const [status, setStatus] = useState<OnlineExamStatus>();
  const [academicYearId, setAcademicYearId] = useState<string>();

  const yearsQuery = useQuery(academicYearsQueryOptions());
  const examsQuery = useQuery(
    onlineExamsQueryOptions({ status, academicYearId }),
  );
  const createExam = useCreateOnlineExam();

  const currentYearId = useMemo(
    () => yearsQuery.data?.find((y) => y.isCurrent)?.id,
    [yearsQuery.data],
  );

  return (
    <div>
      <DashboardPageHeader
        icon={<FormOutlined />}
        title="Online exams"
        description="Build timed quizzes and tests that students take online. Answers save automatically, time is enforced by the server, and objective questions are marked for you."
        extra={
          <Button
            type="primary"
            size="large"
            icon={<PlusOutlined />}
            onClick={() => {
              setInitialValues({
                academicYearId: currentYearId,
                durationMinutes: 30,
                maxAttempts: 1,
                resultsVisibility: "AFTER_CLOSE",
                shuffleQuestions: false,
                shuffleOptions: false,
                window: [
                  dayjs().add(1, "day").hour(9).minute(0).second(0),
                  dayjs().add(1, "day").hour(17).minute(0).second(0),
                ],
              });
              setCreateOpen(true);
            }}
          >
            New online exam
          </Button>
        }
      />

      <Card
        variant="outlined"
        className="overflow-hidden border-teal-900/10 bg-white/90 shadow-md shadow-teal-900/5"
        styles={{ body: { padding: 0 } }}
        title={
          <Space wrap>
            <Select
              allowClear
              placeholder="All years"
              style={{ minWidth: 160 }}
              value={academicYearId}
              onChange={setAcademicYearId}
              options={(yearsQuery.data ?? []).map((y) => ({
                value: y.id,
                label: y.name,
              }))}
            />
            <Select
              allowClear
              placeholder="All statuses"
              style={{ minWidth: 150 }}
              value={status}
              onChange={setStatus}
              options={(
                ["DRAFT", "PUBLISHED", "CLOSED", "ARCHIVED"] as const
              ).map((s) => ({ value: s, label: s.toLowerCase() }))}
            />
          </Space>
        }
      >
        <Table<OnlineExamSummary>
          rowKey="id"
          loading={examsQuery.isPending}
          dataSource={examsQuery.data ?? []}
          size="middle"
          scroll={{ x: "max-content" }}
          onRow={(row) => ({
            onClick: () => router.push(`/dashboard/academics/online-exams/${row.id}`),
            style: { cursor: "pointer" },
          })}
          locale={{
            emptyText: (
              <Empty
                image={Empty.PRESENTED_IMAGE_SIMPLE}
                description="No online exams yet"
              />
            ),
          }}
          columns={[
            {
              title: "Exam",
              key: "title",
              render: (_, row) => (
                <div>
                  <div className="font-medium text-neutral-900">{row.title}</div>
                  <Typography.Text type="secondary" className="text-xs">
                    {row.subject.name ?? "—"} ·{" "}
                    {row.sections
                      .map((s) =>
                        [s.classLevel, s.stream, s.name]
                          .filter(Boolean)
                          .join(" "),
                      )
                      .join(", ")}
                  </Typography.Text>
                </div>
              ),
            },
            {
              title: "Status",
              dataIndex: "status",
              render: (s: OnlineExamStatus, row) => (
                <Space size={4}>
                  <Tag color={EXAM_STATUS_COLORS[s]}>{s.toLowerCase()}</Tag>
                  {row.sebRequired ? <Tag color="geekblue">SEB</Tag> : null}
                </Space>
              ),
            },
            {
              title: "Window",
              key: "window",
              render: (_, row) => formatWindow(row.opensAt, row.closesAt),
            },
            {
              title: "Time limit",
              dataIndex: "durationMinutes",
              render: (m: number) => `${m} min`,
            },
            { title: "Questions", dataIndex: "questionCount" },
            { title: "Points", dataIndex: "totalPoints" },
            { title: "Attempts", dataIndex: "attemptCount" },
          ]}
        />
      </Card>

      <Modal
        title="New online exam"
        open={createOpen}
        onCancel={() => setCreateOpen(false)}
        okText="Create draft"
        onOk={() => form.submit()}
        okButtonProps={{ loading: createExam.isPending }}
        width={720}
        destroyOnHidden
      >
        <Form<OnlineExamFormValues>
          form={form}
          layout="vertical"
          preserve={false}
          initialValues={initialValues}
          onFinish={async (values) => {
            try {
              const exam = await createExam.mutateAsync({
                title: values.title,
                subjectId: values.subjectId,
                academicYearId: values.academicYearId,
                sectionIds: values.sectionIds,
                opensAt: values.window[0].toISOString(),
                closesAt: values.window[1].toISOString(),
                durationMinutes: values.durationMinutes,
                maxAttempts: values.maxAttempts,
                resultsVisibility: values.resultsVisibility,
                shuffleQuestions: values.shuffleQuestions,
                shuffleOptions: values.shuffleOptions,
                instructions: values.instructions || undefined,
              });
              message.success("Draft created. Now add questions.");
              setCreateOpen(false);
              router.push(`/dashboard/academics/online-exams/${exam.id}`);
            } catch (e) {
              message.error(getApiErrorMessage(e, "Could not create the exam."));
            }
          }}
        >
          <OnlineExamFormFields form={form} />
        </Form>
      </Modal>
    </div>
  );
}
