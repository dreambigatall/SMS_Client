"use client";

import { getApiErrorMessage } from "@/lib/api-error";
import {
  useDeleteOnlineExam,
  useReplaceOnlineExamQuestions,
  useUpdateOnlineExam,
  useUpdateOnlineExamStatus,
} from "@/store/serverstate/server/online-exams/mutation";
import { onlineExamDetailQueryOptions } from "@/store/serverstate/server/online-exams/queries";
import {
  EXAM_STATUS_COLORS,
  RESULTS_VISIBILITY_LABELS,
  type OnlineExamDetail,
  type OnlineExamQuestion,
  type OnlineExamStatus,
  type UpdateOnlineExamDto,
} from "@/store/serverstate/server/online-exams/types";
import { ArrowLeftOutlined, FormOutlined, SaveOutlined } from "@ant-design/icons";
import { useQuery } from "@tanstack/react-query";
import {
  Alert,
  App,
  Button,
  Card,
  Descriptions,
  Form,
  Popconfirm,
  Result,
  Skeleton,
  Space,
  Tabs,
  Tag,
  Tooltip,
  Typography,
} from "antd";
import dayjs from "dayjs";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useMemo, useState } from "react";
import { DashboardPageHeader } from "@/components/dashboard/page-header";
import { ExamResultsPanel } from "./exam-results-panel";
import {
  OnlineExamFormFields,
  type OnlineExamFormValues,
} from "./online-exam-form-fields";
import { formatWindow } from "./online-exams-workspace";
import { QuestionBuilder, questionProblems } from "./question-builder";
import { SebSettingsPanel } from "./seb-settings-panel";
import { ExamRosterPanel } from "./exam-roster-panel";
import { ImportFromBankModal } from "../question-bank/import-from-bank-modal";
import { useSaveExamToBank } from "@/store/serverstate/server/question-bank/api";

function toFormValues(exam: OnlineExamDetail): OnlineExamFormValues {
  return {
    title: exam.title,
    subjectId: exam.subject.id,
    academicYearId: exam.academicYear.id,
    sectionIds: exam.sections.map((s) => s.id),
    window: [dayjs(exam.opensAt), dayjs(exam.closesAt)],
    durationMinutes: exam.durationMinutes,
    maxAttempts: exam.maxAttempts,
    resultsVisibility: exam.resultsVisibility,
    shuffleQuestions: exam.shuffleQuestions,
    shuffleOptions: exam.shuffleOptions,
    instructions: exam.instructions ?? undefined,
  };
}

function StatusActions({ exam }: { exam: OnlineExamDetail }) {
  const { message } = App.useApp();
  const router = useRouter();
  const updateStatus = useUpdateOnlineExamStatus();
  const deleteExam = useDeleteOnlineExam();

  const go = async (status: OnlineExamStatus, done: string) => {
    try {
      await updateStatus.mutateAsync({ examId: exam.id, status });
      message.success(done);
    } catch (e) {
      message.error(getApiErrorMessage(e, "Could not change the status."));
    }
  };
  const loading = updateStatus.isPending;

  return (
    <Space wrap>
      {exam.status === "DRAFT" ? (
        <>
          <Popconfirm
            title="Publish this exam?"
            description="Students in the selected classes will see it. Questions can't be edited after publishing."
            onConfirm={() => go("PUBLISHED", "Published.")}
          >
            <Button type="primary" loading={loading}>
              Publish
            </Button>
          </Popconfirm>
          {exam.attemptCount === 0 ? (
            <Popconfirm
              title="Delete this draft?"
              onConfirm={async () => {
                try {
                  await deleteExam.mutateAsync(exam.id);
                  message.success("Deleted.");
                  router.replace("/dashboard/academics/online-exams");
                } catch (e) {
                  message.error(getApiErrorMessage(e, "Could not delete."));
                }
              }}
            >
              <Button danger loading={deleteExam.isPending}>
                Delete
              </Button>
            </Popconfirm>
          ) : null}
        </>
      ) : null}
      {exam.status === "PUBLISHED" ? (
        <>
          {exam.attemptCount === 0 ? (
            <Button loading={loading} onClick={() => go("DRAFT", "Back to draft.")}>
              Unpublish
            </Button>
          ) : null}
          <Popconfirm
            title="Close the exam now?"
            description="Anyone still writing is submitted automatically."
            onConfirm={() => go("CLOSED", "Exam closed.")}
          >
            <Button danger loading={loading}>
              Close now
            </Button>
          </Popconfirm>
        </>
      ) : null}
      {exam.status === "CLOSED" ? (
        <>
          <Button loading={loading} onClick={() => go("PUBLISHED", "Reopened.")}>
            Reopen
          </Button>
          <Button loading={loading} onClick={() => go("ARCHIVED", "Archived.")}>
            Archive
          </Button>
        </>
      ) : null}
    </Space>
  );
}

export function OnlineExamEditor({ examId }: { examId: string }) {
  const { message } = App.useApp();
  const examQuery = useQuery(onlineExamDetailQueryOptions(examId));
  const exam = examQuery.data;
  const updateExam = useUpdateOnlineExam();
  const replaceQuestions = useReplaceOnlineExamQuestions();
  const saveToBank = useSaveExamToBank();
  const [importOpen, setImportOpen] = useState(false);
  const [form] = Form.useForm<OnlineExamFormValues>();
  // Unsaved edits; null means "show what the server has".
  const [draftQuestions, setDraftQuestions] = useState<
    OnlineExamQuestion[] | null
  >(null);
  const questions = useMemo(
    () => draftQuestions ?? exam?.questions ?? [],
    [draftQuestions, exam?.questions],
  );
  const questionsDirty = draftQuestions !== null;
  const [tab, setTab] = useState("questions");

  useEffect(() => {
    if (exam) form.setFieldsValue(toFormValues(exam));
  }, [exam, form]);

  const isDraft = exam?.status === "DRAFT";
  const problems = useMemo(
    () => questions.flatMap((q) => questionProblems(q)).length,
    [questions],
  );
  const totalPoints = questions.reduce((sum, q) => sum + (q.points || 0), 0);

  if (examQuery.isError) {
    return (
      <Result
        status="404"
        title="Exam not found"
        subTitle={getApiErrorMessage(examQuery.error, "You may not have access to it.")}
        extra={
          <Link href="/dashboard/academics/online-exams">
            <Button>Back to online exams</Button>
          </Link>
        }
      />
    );
  }
  if (!exam) return <Skeleton active />;

  return (
    <div>
      <Link
        href="/dashboard/academics/online-exams"
        className="mb-3 inline-flex items-center gap-1 text-sm text-teal-700"
      >
        <ArrowLeftOutlined /> All online exams
      </Link>
      <DashboardPageHeader
        icon={<FormOutlined />}
        title={exam.title}
        description={
          <span>
            <Tag color={EXAM_STATUS_COLORS[exam.status]}>
              {exam.status.toLowerCase()}
            </Tag>
            {exam.subject.name} · {formatWindow(exam.opensAt, exam.closesAt)} ·{" "}
            {exam.durationMinutes} min · {exam.totalPoints} pts
            {exam.sebRequired ? (
              <Tag color="geekblue" className="!ml-2">
                Safe Exam Browser
              </Tag>
            ) : null}
          </span>
        }
        extra={<StatusActions exam={exam} />}
      />

      <Tabs
        activeKey={tab}
        onChange={setTab}
        items={[
          {
            key: "questions",
            label: `Questions (${questions.length})`,
            children: (
              <div className="max-w-4xl space-y-4">
                {!isDraft ? (
                  <Alert
                    type="info"
                    showIcon
                    message="Questions are locked"
                    description={
                      exam.attemptCount
                        ? "Students have started this exam, so the questions can no longer change."
                        : "Unpublish the exam to edit its questions."
                    }
                  />
                ) : null}
                <Space wrap>
                  {isDraft ? (
                    <Tooltip
                      title={
                        questionsDirty
                          ? "Save your changes first"
                          : "Pick questions from this subject's bank"
                      }
                    >
                      <Button
                        disabled={questionsDirty}
                        onClick={() => setImportOpen(true)}
                      >
                        Add from question bank
                      </Button>
                    </Tooltip>
                  ) : null}
                  <Popconfirm
                    title="Save these questions to the question bank?"
                    description="Other teachers of this subject can then reuse them. Questions already in the bank are skipped."
                    disabled={!exam.questions.length || questionsDirty}
                    onConfirm={async () => {
                      try {
                        const res = await saveToBank.mutateAsync({
                          examId: exam.id,
                        });
                        message.success(
                          `Saved ${res.saved} question(s) to the bank${
                            res.duplicates
                              ? `, ${res.duplicates} already there`
                              : ""
                          }.`,
                        );
                      } catch (e) {
                        message.error(
                          getApiErrorMessage(e, "Could not save to the bank."),
                        );
                      }
                    }}
                  >
                    <Button
                      loading={saveToBank.isPending}
                      disabled={!exam.questions.length || questionsDirty}
                    >
                      Save questions to bank
                    </Button>
                  </Popconfirm>
                </Space>
                <QuestionBuilder
                  questions={questions}
                  readOnly={!isDraft}
                  onChange={setDraftQuestions}
                />
                {isDraft ? (
                  <Card size="small" className="sticky bottom-4 shadow-lg">
                    <div className="flex flex-wrap items-center justify-between gap-3">
                      <Typography.Text>
                        {questions.length} question(s) · {totalPoints} points
                        {problems ? (
                          <Typography.Text type="warning">
                            {" "}
                            · {problems} issue(s) to fix
                          </Typography.Text>
                        ) : null}
                      </Typography.Text>
                      <Button
                        type="primary"
                        icon={<SaveOutlined />}
                        disabled={!questionsDirty || problems > 0}
                        loading={replaceQuestions.isPending}
                        onClick={async () => {
                          try {
                            await replaceQuestions.mutateAsync({
                              examId: exam.id,
                              questions,
                            });
                            setDraftQuestions(null);
                            message.success("Questions saved.");
                          } catch (e) {
                            message.error(
                              getApiErrorMessage(e, "Could not save questions."),
                            );
                          }
                        }}
                      >
                        Save questions
                      </Button>
                    </div>
                  </Card>
                ) : null}
              </div>
            ),
          },
          {
            key: "settings",
            label: "Settings",
            children: (
              <Card className="max-w-3xl">
                {exam.status !== "DRAFT" ? (
                  <Alert
                    className="mb-4"
                    type="info"
                    showIcon
                    message={
                      exam.status === "PUBLISHED"
                        ? "While published you can change the title, instructions, closing time and when results are shown."
                        : "You can still change the title, instructions and when results are shown."
                    }
                  />
                ) : null}
                <Form<OnlineExamFormValues>
                  form={form}
                  layout="vertical"
                  onFinish={async (values) => {
                    const body: UpdateOnlineExamDto =
                      exam.status === "DRAFT"
                        ? {
                            title: values.title,
                            subjectId: values.subjectId,
                            sectionIds: values.sectionIds,
                            opensAt: values.window[0].toISOString(),
                            closesAt: values.window[1].toISOString(),
                            durationMinutes: values.durationMinutes,
                            maxAttempts: values.maxAttempts,
                            resultsVisibility: values.resultsVisibility,
                            shuffleQuestions: values.shuffleQuestions,
                            shuffleOptions: values.shuffleOptions,
                            instructions: values.instructions ?? "",
                          }
                        : {
                            title: values.title,
                            instructions: values.instructions ?? "",
                            resultsVisibility: values.resultsVisibility,
                            ...(exam.status === "PUBLISHED"
                              ? { closesAt: values.window[1].toISOString() }
                              : {}),
                          };
                    try {
                      await updateExam.mutateAsync({ examId: exam.id, body });
                      message.success("Settings saved.");
                    } catch (e) {
                      message.error(getApiErrorMessage(e, "Could not save settings."));
                    }
                  }}
                >
                  <OnlineExamFormFields
                    form={form}
                    lockStructure={exam.status !== "DRAFT"}
                    lockSchedule={exam.status !== "DRAFT"}
                  />
                  <Button
                    type="primary"
                    htmlType="submit"
                    loading={updateExam.isPending}
                  >
                    Save settings
                  </Button>
                </Form>
                <Descriptions size="small" className="mt-6" column={1}>
                  <Descriptions.Item label="Results">
                    {RESULTS_VISIBILITY_LABELS[exam.resultsVisibility]}
                  </Descriptions.Item>
                  <Descriptions.Item label="Created by">
                    {[exam.createdBy.firstName, exam.createdBy.lastName]
                      .filter(Boolean)
                      .join(" ") || "—"}
                  </Descriptions.Item>
                </Descriptions>
              </Card>
            ),
          },
          {
            key: "students",
            label: "Students & extra time",
            children: <ExamRosterPanel exam={exam} />,
          },
          {
            key: "seb",
            label: exam.sebRequired ? "Safe Exam Browser ✓" : "Safe Exam Browser",
            children: <SebSettingsPanel examId={exam.id} status={exam.status} />,
          },
          {
            key: "results",
            label: `Results (${exam.attemptCount})`,
            disabled: exam.status === "DRAFT" && exam.attemptCount === 0,
            children: <ExamResultsPanel examId={exam.id} />,
          },
        ]}
      />
      {importOpen ? (
        <ImportFromBankModal
          open
          examId={exam.id}
          subjectId={exam.subject.id}
          subjectName={exam.subject.name}
          onClose={() => setImportOpen(false)}
        />
      ) : null}
    </div>
  );
}
