"use client";

import {
  Badge,
  Button,
  confirm,
  Facts,
  Form,
  Notice,
  PageHeader,
  Panel,
  Result,
  Skeleton,
  Tabs,
  TabsList,
  TabsPanel,
  TabsTab,
  toast,
} from "@/components/ui";
import { getApiErrorMessage } from "@/lib/api-error";
import {
  useDeleteOnlineExam,
  useReplaceOnlineExamQuestions,
  useUpdateOnlineExam,
  useUpdateOnlineExamStatus,
} from "@/store/serverstate/server/online-exams/mutation";
import { onlineExamDetailQueryOptions } from "@/store/serverstate/server/online-exams/queries";
import type {
  OnlineExamDetail,
  OnlineExamQuestion,
  OnlineExamStatus,
  UpdateOnlineExamDto,
} from "@/store/serverstate/server/online-exams/types";
import { useSaveExamToBank } from "@/store/serverstate/server/question-bank/api";
import { DatabaseOutlined, SaveOutlined } from "@ant-design/icons";
import { useQuery } from "@tanstack/react-query";
import dayjs from "dayjs";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useMemo, useState } from "react";
import { ImportFromBankModal } from "../question-bank/import-from-bank-modal";
import { count, ExamStatusBadge, formatWindow } from "./exam-bits";
import { ExamResultsPanel } from "./exam-results-panel";
import { ExamRosterPanel } from "./exam-roster-panel";
import {
  LOCAL_DATE_TIME,
  OnlineExamFormFields,
  type OnlineExamFormValues,
} from "./online-exam-form-fields";
import "./online-exams.css";
import { QuestionBuilder, questionProblems } from "./question-builder";
import { SebSettingsPanel } from "./seb-settings-panel";

const LIST_HREF = "/dashboard/academics/online-exams";

function toFormValues(exam: OnlineExamDetail): OnlineExamFormValues {
  return {
    title: exam.title,
    subjectId: exam.subject.id,
    academicYearId: exam.academicYear.id,
    sectionIds: exam.sections.map((s) => s.id),
    opensAt: dayjs(exam.opensAt).format(LOCAL_DATE_TIME),
    closesAt: dayjs(exam.closesAt).format(LOCAL_DATE_TIME),
    durationMinutes: exam.durationMinutes,
    maxAttempts: exam.maxAttempts,
    resultsVisibility: exam.resultsVisibility,
    shuffleQuestions: exam.shuffleQuestions,
    shuffleOptions: exam.shuffleOptions,
    instructions: exam.instructions ?? undefined,
  };
}

/** The box holds whole minutes: a time nobody changed goes back with the seconds it had. */
function toIso(local: string, saved: string) {
  return dayjs(saved).format(LOCAL_DATE_TIME) === local ? saved : dayjs(local).toISOString();
}

function StatusActions({ exam, unsaved }: { exam: OnlineExamDetail; unsaved: boolean }) {
  const router = useRouter();
  const updateStatus = useUpdateOnlineExamStatus();
  const deleteExam = useDeleteOnlineExam();
  const busy = updateStatus.isPending;

  const change = async (status: OnlineExamStatus, done: string) => {
    try {
      await updateStatus.mutateAsync({ examId: exam.id, status });
    } catch (e) {
      throw new Error(getApiErrorMessage(e, "Could not change the status."));
    }
    toast.success(done);
  };
  /** For changes that need no question first: a problem shows as a toast. */
  const changeNow = (status: OnlineExamStatus, done: string) =>
    void change(status, done).catch((e: Error) => toast.error(e.message));

  if (exam.status === "DRAFT") {
    return (
      <>
        {exam.attemptCount === 0 ? (
          <Button
            variant="quiet"
            className="ui-danger-text"
            onClick={() =>
              void confirm({
                title: "Delete this draft?",
                description: "Its questions and settings go with it. This can't be undone.",
                confirmLabel: "Delete",
                pendingLabel: "Deleting…",
                danger: true,
                action: async () => {
                  try {
                    await deleteExam.mutateAsync(exam.id);
                  } catch (e) {
                    throw new Error(getApiErrorMessage(e, "Could not delete."));
                  }
                  toast.success("Deleted.");
                  router.replace(LIST_HREF);
                },
              })
            }
          >
            Delete
          </Button>
        ) : null}
        <Button
          variant="primary"
          disabled={busy}
          onClick={() =>
            void confirm({
              title: "Publish this exam?",
              description:
                "Students in the selected classes will see it. Questions can't be edited after publishing.",
              body: unsaved ? (
                <Notice tone="warning">
                  You have question changes that aren&apos;t saved. They won&apos;t be in the published exam.
                </Notice>
              ) : null,
              confirmLabel: "Publish",
              pendingLabel: "Publishing…",
              action: () => change("PUBLISHED", "Published."),
            })
          }
        >
          Publish
        </Button>
      </>
    );
  }

  if (exam.status === "PUBLISHED") {
    return (
      <>
        {exam.attemptCount === 0 ? (
          <Button disabled={busy} onClick={() => changeNow("DRAFT", "Back to draft.")}>
            Unpublish
          </Button>
        ) : null}
        <Button
          variant="danger"
          disabled={busy}
          onClick={() =>
            void confirm({
              title: "Close the exam now?",
              description: "Anyone still writing is submitted automatically.",
              confirmLabel: "Close exam",
              pendingLabel: "Closing…",
              danger: true,
              action: () => change("CLOSED", "Exam closed."),
            })
          }
        >
          Close now
        </Button>
      </>
    );
  }

  if (exam.status === "CLOSED") {
    return (
      <>
        <Button disabled={busy} onClick={() => changeNow("ARCHIVED", "Archived.")}>
          Archive
        </Button>
        <Button disabled={busy} onClick={() => changeNow("PUBLISHED", "Reopened.")}>
          Reopen
        </Button>
      </>
    );
  }
  return null;
}

function QuestionsTab({
  exam,
  draft,
  onDraftChange,
}: {
  exam: OnlineExamDetail;
  /** Unsaved edits; null means "show what the server has". */
  draft: OnlineExamQuestion[] | null;
  onDraftChange: (next: OnlineExamQuestion[] | null) => void;
}) {
  const replaceQuestions = useReplaceOnlineExamQuestions();
  const saveToBank = useSaveExamToBank();
  const [importOpen, setImportOpen] = useState(false);
  const questions = draft ?? exam.questions;
  const dirty = draft !== null;
  const isDraft = exam.status === "DRAFT";
  const problems = useMemo(
    () => questions.flatMap((q) => questionProblems(q)).length,
    [questions],
  );
  const totalPoints = questions.reduce((sum, q) => sum + (q.points || 0), 0);

  const save = async () => {
    try {
      await replaceQuestions.mutateAsync({ examId: exam.id, questions });
      onDraftChange(null);
      toast.success("Questions saved.");
    } catch (e) {
      toast.error(getApiErrorMessage(e, "Could not save questions."));
    }
  };

  const copyToBank = () =>
    void confirm({
      title: "Save these questions to the question bank?",
      description:
        "Other teachers of this subject can then reuse them. Questions already in the bank are skipped.",
      confirmLabel: "Save to bank",
      pendingLabel: "Saving…",
      action: async () => {
        let result: Awaited<ReturnType<typeof saveToBank.mutateAsync>>;
        try {
          result = await saveToBank.mutateAsync({ examId: exam.id });
        } catch (e) {
          throw new Error(getApiErrorMessage(e, "Could not save to the bank."));
        }
        toast.success(
          `Saved ${count(result.saved, "question")} to the bank${
            result.duplicates ? `, ${result.duplicates} already there` : ""
          }.`,
        );
      },
    });

  return (
    <div className="ox-stack ox-narrow">
      {isDraft ? null : (
        <Notice tone="info">
          Questions are locked.{" "}
          {exam.attemptCount
            ? "Students have started this exam, so they can no longer change."
            : "Unpublish the exam to edit them."}
        </Notice>
      )}
      <div className="ox-toolbar">
        <div className="ox-badges">
          {isDraft ? (
            <Button disabled={dirty} onClick={() => setImportOpen(true)}>
              <DatabaseOutlined aria-hidden="true" /> Add from question bank
            </Button>
          ) : null}
          <Button
            variant="quiet"
            disabled={!exam.questions.length || dirty || saveToBank.isPending}
            onClick={copyToBank}
          >
            Save questions to bank
          </Button>
        </div>
        {dirty ? <span className="ox-hint">Save your changes to use the question bank.</span> : null}
      </div>

      <QuestionBuilder questions={questions} readOnly={!isDraft} onChange={onDraftChange} />

      {isDraft ? (
        <div className="ox-savebar">
          <p>
            {count(questions.length, "question")} · {count(totalPoints, "point")}
            {problems ? <span className="ox-warn"> · {count(problems, "thing")} to fix</span> : null}
          </p>
          <Button
            variant="primary"
            disabled={!dirty || problems > 0 || replaceQuestions.isPending}
            onClick={save}
          >
            <SaveOutlined aria-hidden="true" />{" "}
            {replaceQuestions.isPending ? "Saving…" : "Save questions"}
          </Button>
        </div>
      ) : null}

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

function SettingsTab({ exam }: { exam: OnlineExamDetail }) {
  const [form] = Form.useForm<OnlineExamFormValues>();
  const updateExam = useUpdateOnlineExam();

  useEffect(() => {
    form.setFieldsValue(toFormValues(exam));
  }, [exam, form]);

  const save = async (values: OnlineExamFormValues) => {
    const always = {
      title: values.title,
      instructions: values.instructions ?? "",
      resultsVisibility: values.resultsVisibility,
    };
    const body: UpdateOnlineExamDto =
      exam.status === "DRAFT"
        ? {
            ...always,
            subjectId: values.subjectId,
            sectionIds: values.sectionIds,
            opensAt: toIso(values.opensAt, exam.opensAt),
            closesAt: toIso(values.closesAt, exam.closesAt),
            durationMinutes: values.durationMinutes,
            maxAttempts: values.maxAttempts,
            shuffleQuestions: values.shuffleQuestions,
            shuffleOptions: values.shuffleOptions,
          }
        : {
            ...always,
            ...(exam.status === "PUBLISHED"
              ? { closesAt: toIso(values.closesAt, exam.closesAt) }
              : {}),
          };
    try {
      await updateExam.mutateAsync({ examId: exam.id, body });
      toast.success("Settings saved.");
    } catch (e) {
      toast.error(getApiErrorMessage(e, "Could not save settings."));
    }
  };

  return (
    <div className="ox-stack ox-narrow">
      {exam.status === "DRAFT" ? null : (
        <Notice tone="info">
          {exam.status === "PUBLISHED"
            ? "While published you can change the title, instructions, closing time and when results are shown."
            : "You can still change the title, instructions and when results are shown."}
        </Notice>
      )}
      <Panel title="Exam settings">
        <Form<OnlineExamFormValues>
          form={form}
          layout="vertical"
          requiredMark={false}
          initialValues={toFormValues(exam)}
          onFinish={save}
        >
          <OnlineExamFormFields
            form={form}
            lockStructure={exam.status !== "DRAFT"}
            lockOpening={exam.status !== "DRAFT"}
            lockClosing={exam.status !== "DRAFT" && exam.status !== "PUBLISHED"}
          />
          <Button type="submit" variant="primary" disabled={updateExam.isPending}>
            {updateExam.isPending ? "Saving…" : "Save settings"}
          </Button>
        </Form>
      </Panel>
      <Panel title="About this exam">
        <Facts
          items={[
            {
              label: "Created by",
              value:
                [exam.createdBy.firstName, exam.createdBy.lastName].filter(Boolean).join(" ") || "—",
            },
            {
              label: "Published",
              value: exam.publishedAt ? dayjs(exam.publishedAt).format("MMM D, YYYY HH:mm") : "Not yet",
            },
          ]}
        />
      </Panel>
    </div>
  );
}

type ExamTab = "questions" | "settings" | "students" | "seb" | "results";

export function OnlineExamEditor({ examId }: { examId: string }) {
  const examQuery = useQuery(onlineExamDetailQueryOptions(examId));
  const exam = examQuery.data;
  const [draftQuestions, setDraftQuestions] = useState<OnlineExamQuestion[] | null>(null);
  const [tab, setTab] = useState<ExamTab>("questions");
  // Settings and SEB hold typing that isn't saved yet: once opened they stay on the page, hidden.
  const [opened, setOpened] = useState<ExamTab[]>(["questions"]);

  if (examQuery.isError) {
    return (
      <Result
        status="404"
        title="Exam not found"
        subTitle={getApiErrorMessage(examQuery.error, "You may not have access to it.")}
        extra={<Button render={<Link href={LIST_HREF} />}>Back to online exams</Button>}
      />
    );
  }
  if (!exam) return <Skeleton active />;

  const questionCount = (draftQuestions ?? exam.questions).length;

  return (
    <div>
      <PageHeader
        backHref={LIST_HREF}
        backLabel="Back to online exams"
        title={exam.title}
        description={
          <span className="ox-badges">
            <ExamStatusBadge status={exam.status} />
            {exam.sebRequired ? <Badge tone="info">Safe Exam Browser</Badge> : null}
            <span>
              {[
                exam.subject.name,
                formatWindow(exam.opensAt, exam.closesAt),
                `${exam.durationMinutes} min`,
                count(exam.totalPoints, "point"),
              ]
                .filter(Boolean)
                .join(" · ")}
            </span>
          </span>
        }
        actions={<StatusActions exam={exam} unsaved={draftQuestions !== null} />}
      />

      <Tabs<ExamTab>
        value={tab}
        onValueChange={(next) => {
          if (!next) return;
          setTab(next);
          setOpened((was) => (was.includes(next) ? was : [...was, next]));
        }}
      >
        <TabsList aria-label="Exam">
          <TabsTab value="questions">Questions ({questionCount})</TabsTab>
          <TabsTab value="settings">Settings</TabsTab>
          <TabsTab value="students">Students &amp; extra time</TabsTab>
          <TabsTab value="seb">Safe Exam Browser{exam.sebRequired ? " (on)" : ""}</TabsTab>
          <TabsTab value="results" disabled={exam.status === "DRAFT" && exam.attemptCount === 0}>
            Results ({exam.attemptCount})
          </TabsTab>
        </TabsList>
        <TabsPanel value="questions">
          <QuestionsTab exam={exam} draft={draftQuestions} onDraftChange={setDraftQuestions} />
        </TabsPanel>
        <TabsPanel value="settings" keepMounted>
          {opened.includes("settings") ? <SettingsTab exam={exam} /> : null}
        </TabsPanel>
        <TabsPanel value="students">
          <ExamRosterPanel exam={exam} />
        </TabsPanel>
        <TabsPanel value="seb" keepMounted>
          {opened.includes("seb") ? <SebSettingsPanel examId={exam.id} status={exam.status} /> : null}
        </TabsPanel>
        <TabsPanel value="results">
          <ExamResultsPanel examId={exam.id} />
        </TabsPanel>
      </Tabs>
    </div>
  );
}
