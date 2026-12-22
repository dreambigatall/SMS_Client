"use client";

import {
  Badge,
  Button,
  DataTable,
  Form,
  LoadError,
  Modal,
  PageHeader,
  Panel,
  SelectField,
  toast,
} from "@/components/ui";
import { getApiErrorMessage } from "@/lib/api-error";
import { academicYearsQueryOptions } from "@/store/serverstate/server/academics/queries";
import { useCreateOnlineExam } from "@/store/serverstate/server/online-exams/mutation";
import { onlineExamsQueryOptions } from "@/store/serverstate/server/online-exams/queries";
import type {
  OnlineExamStatus,
  OnlineExamSummary,
} from "@/store/serverstate/server/online-exams/types";
import { FormOutlined, PlusOutlined } from "@ant-design/icons";
import { useQuery } from "@tanstack/react-query";
import dayjs from "dayjs";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";
import {
  count,
  EXAM_STATUS_LABELS,
  ExamStatusBadge,
  formatWindow,
  sectionName,
} from "./exam-bits";
import {
  LOCAL_DATE_TIME,
  OnlineExamFormFields,
  type OnlineExamFormValues,
} from "./online-exam-form-fields";
import "./online-exams.css";

/** A select can't hold "no value" as a choice, so "all" stands for it. */
const ALL = "all";
const PAGE_SIZE = 20;

const STATUS_OPTIONS = [
  { value: ALL, label: "All statuses" },
  ...(Object.keys(EXAM_STATUS_LABELS) as OnlineExamStatus[]).map((s) => ({
    value: s,
    label: EXAM_STATUS_LABELS[s],
  })),
];

const examHref = (id: string) => `/dashboard/academics/online-exams/${id}`;

function NewExamForm({
  currentYearId,
  onClose,
}: {
  currentYearId?: string;
  onClose: () => void;
}) {
  const router = useRouter();
  const [form] = Form.useForm<OnlineExamFormValues>();
  const createExam = useCreateOnlineExam();
  const [initialValues] = useState<Partial<OnlineExamFormValues>>(() => {
    const tomorrow = dayjs().add(1, "day").minute(0).second(0);
    return {
      academicYearId: currentYearId,
      durationMinutes: 30,
      maxAttempts: 1,
      resultsVisibility: "AFTER_CLOSE",
      shuffleQuestions: false,
      shuffleOptions: false,
      opensAt: tomorrow.hour(9).format(LOCAL_DATE_TIME),
      closesAt: tomorrow.hour(17).format(LOCAL_DATE_TIME),
    };
  });

  return (
    <Form<OnlineExamFormValues>
      form={form}
      layout="vertical"
      requiredMark={false}
      initialValues={initialValues}
      onFinish={async (values) => {
        try {
          const exam = await createExam.mutateAsync({
            title: values.title,
            subjectId: values.subjectId,
            academicYearId: values.academicYearId,
            sectionIds: values.sectionIds,
            opensAt: dayjs(values.opensAt).toISOString(),
            closesAt: dayjs(values.closesAt).toISOString(),
            durationMinutes: values.durationMinutes,
            maxAttempts: values.maxAttempts,
            resultsVisibility: values.resultsVisibility,
            shuffleQuestions: values.shuffleQuestions,
            shuffleOptions: values.shuffleOptions,
            instructions: values.instructions || undefined,
          });
          toast.success("Draft created. Now add questions.");
          onClose();
          router.push(examHref(exam.id));
        } catch (e) {
          toast.error(getApiErrorMessage(e, "Could not create the exam."));
        }
      }}
    >
      <OnlineExamFormFields form={form} />
      <div className="ui-modal-foot">
        <Button type="button" variant="quiet" onClick={onClose}>
          Cancel
        </Button>
        <Button type="submit" variant="primary" disabled={createExam.isPending}>
          {createExam.isPending ? "Creating…" : "Create draft"}
        </Button>
      </div>
    </Form>
  );
}

export function OnlineExamsWorkspace() {
  const router = useRouter();
  const [createOpen, setCreateOpen] = useState(false);
  const [status, setStatus] = useState<OnlineExamStatus>();
  const [academicYearId, setAcademicYearId] = useState<string>();

  const yearsQuery = useQuery(academicYearsQueryOptions());
  const examsQuery = useQuery(onlineExamsQueryOptions({ status, academicYearId }));
  const currentYearId = yearsQuery.data?.find((y) => y.isCurrent)?.id;
  const filtered = Boolean(status || academicYearId);

  return (
    <div>
      <PageHeader
        icon={<FormOutlined />}
        title="Online exams"
        description="Build timed quizzes and tests that students take online. Answers save automatically, time is enforced by the server, and objective questions are marked for you."
        actions={
          <Button variant="primary" onClick={() => setCreateOpen(true)}>
            <PlusOutlined aria-hidden="true" /> New online exam
          </Button>
        }
      />

      <Panel className="ox-filters">
        <div className="ui-toolbar">
          <SelectField
            label="Academic year"
            options={[
              { value: ALL, label: "All years" },
              ...(yearsQuery.data ?? []).map((y) => ({ value: y.id, label: y.name })),
            ]}
            value={academicYearId ?? ALL}
            onValueChange={(next) => setAcademicYearId(next && next !== ALL ? next : undefined)}
          />
          <SelectField
            label="Status"
            options={STATUS_OPTIONS}
            value={status ?? ALL}
            onValueChange={(next) =>
              setStatus(next && next !== ALL ? (next as OnlineExamStatus) : undefined)
            }
          />
        </div>
      </Panel>

      {examsQuery.isError ? (
        <LoadError
          message={getApiErrorMessage(examsQuery.error, "The exams could not be loaded.")}
          onRetry={examsQuery.refetch}
        />
      ) : (
        <DataTable<OnlineExamSummary>
          framed
          rowKey="id"
          loading={examsQuery.isPending}
          dataSource={examsQuery.data ?? []}
          scroll={{ x: 820 }}
          pagination={{ pageSize: PAGE_SIZE, hideOnSinglePage: true, showSizeChanger: false }}
          onRow={(row) => ({
            onClick: () => router.push(examHref(row.id)),
            className: "ox-row",
          })}
          emptyText={
            filtered
              ? "No exams match these filters."
              : "No online exams yet. Create one to start adding questions."
          }
          columns={[
            {
              title: "Exam",
              key: "title",
              render: (_, row) => (
                <>
                  <Link
                    href={examHref(row.id)}
                    className="ui-row-link"
                    onClick={(e) => e.stopPropagation()}
                  >
                    {row.title}
                  </Link>
                  <span className="ui-cell-note">
                    {[
                      row.subject.name,
                      row.sections.map((s) => sectionName(row, s.id)).join(", "),
                    ]
                      .filter(Boolean)
                      .join(" · ")}
                  </span>
                </>
              ),
            },
            {
              title: "Status",
              key: "status",
              width: 190,
              render: (_, row) => (
                <span className="ox-badges">
                  <ExamStatusBadge status={row.status} />
                  {row.sebRequired ? <Badge tone="info">SEB</Badge> : null}
                </span>
              ),
            },
            {
              title: "Available",
              key: "window",
              width: 250,
              render: (_, row) => (
                <>
                  {formatWindow(row.opensAt, row.closesAt)}
                  <span className="ui-cell-note">{row.durationMinutes} min to finish</span>
                </>
              ),
            },
            {
              title: "Questions",
              key: "questions",
              width: 120,
              render: (_, row) => (
                <>
                  {row.questionCount}
                  <span className="ui-cell-note">{count(row.totalPoints, "point")}</span>
                </>
              ),
            },
            { title: "Attempts", dataIndex: "attemptCount", width: 110 },
          ]}
        />
      )}

      <Modal
        open={createOpen}
        onOpenChange={setCreateOpen}
        title="New online exam"
        description="Set it up as a draft. Students see nothing until you publish it."
        size="lg"
      >
        <NewExamForm currentYearId={currentYearId} onClose={() => setCreateOpen(false)} />
      </Modal>
    </div>
  );
}
