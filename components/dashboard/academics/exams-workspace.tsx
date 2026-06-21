"use client";

import "./exams-workspace.css";
import { getApiErrorMessage } from "@/lib/api-error";
import { PERMISSIONS } from "@/lib/constants";
import {
  useCreateExamPeriod,
  useSaveExamScores,
  useUpdateExamPeriodStatus,
} from "@/store/serverstate/server/academics/mutation";
import {
  academicTermsQueryOptions,
  academicYearsQueryOptions,
  examAssignmentsQueryOptions,
  examMissingScoresQueryOptions,
  examPeriodsQueryOptions,
  examScoreGridQueryOptions,
  sectionsQueryOptions,
} from "@/store/serverstate/server/academics/queries";
import type {
  ExamAssignment,
  ExamPeriod,
  ExamPeriodStatus,
  SectionEnrollment,
} from "@/store/serverstate/server/academics/types";
import { getSessionUser } from "@/store/uistate/user-session";
import {
  InfoCircleOutlined,
  LockOutlined,
  PlusOutlined,
  SaveOutlined,
} from "@ant-design/icons";
import { useQuery } from "@tanstack/react-query";
import {
  App,
  DatePicker,
  Form,
  Input,
  InputNumber,
  Modal,
  Popconfirm,
  Select,
  Spin,
} from "antd";
import dayjs from "dayjs";
import { startTransition, useEffect, useMemo, useState } from "react";

const { RangePicker } = DatePicker;

type ExamPeriodFormValues = {
  name: string;
  academicYearId: string;
  academicTermId?: string;
  dateRange: [dayjs.Dayjs, dayjs.Dayjs];
  maxScore: number;
  sectionIds: string[];
};

const STATUS_LABELS: Record<string, string> = {
  DRAFT: "Draft",
  OPEN: "Open",
  LOCKED: "Locked",
  PUBLISHED: "Published",
};

function personName(student: SectionEnrollment["student"]) {
  return (
    `${student?.firstName ?? ""} ${student?.lastName ?? ""}`.trim() ||
    student?.admissionNumber ||
    "Student"
  );
}

function studentInitials(student: SectionEnrollment["student"]) {
  const first = student?.firstName?.trim();
  const last = student?.lastName?.trim();
  if (first && last) return `${first[0]}${last[0]}`.toUpperCase();
  return personName(student).slice(0, 2).toUpperCase();
}

function assignmentIds(assignment: ExamAssignment) {
  return {
    sectionId: assignment.sectionId ?? assignment.section?.id,
    subjectId: assignment.subjectId ?? assignment.subject?.id,
    academicYearId: assignment.academicYearId ?? assignment.academicYear?.id,
    academicTermId: assignment.academicTermId ?? assignment.academicTerm?.id,
  };
}

function assignmentKey(assignment: ExamAssignment) {
  const ids = assignmentIds(assignment);
  return [
    ids.sectionId,
    ids.subjectId,
    ids.academicYearId,
    ids.academicTermId ?? "",
  ].join(":");
}

function assignmentLabel(assignment: ExamAssignment) {
  const ids = assignmentIds(assignment);
  const section = assignment.section;
  return [
    section?.classLevel?.name,
    section?.stream?.name,
    section?.name ?? ids.sectionId,
    assignment.subject?.name ?? ids.subjectId,
    assignment.academicTerm?.name,
  ]
    .filter(Boolean)
    .join(" - ");
}

function sectionLabel(
  section: NonNullable<ExamPeriod["sections"]>[number]["section"],
) {
  return [
    section?.classLevel?.name,
    section?.stream?.name,
    section?.name ?? section?.id,
  ]
    .filter(Boolean)
    .join(" - ");
}

function toNumber(value: number | string | null | undefined) {
  if (value === null || value === undefined || value === "") return undefined;
  const n = Number(value);
  return Number.isFinite(n) ? n : undefined;
}

export function ExamsWorkspace() {
  const { message } = App.useApp();
  const [form] = Form.useForm<ExamPeriodFormValues>();
  const [selectedPeriodId, setSelectedPeriodId] = useState<string>();
  const [selectedAssignmentKey, setSelectedAssignmentKey] = useState<string>();
  const [isPeriodModalOpen, setIsPeriodModalOpen] = useState(false);
  const [periodYearId, setPeriodYearId] = useState<string>();
  const [scoresByStudent, setScoresByStudent] = useState<
    Record<string, number | undefined>
  >({});

  const sessionUser = getSessionUser();
  const canManageExams = Boolean(
    sessionUser?.permissions?.includes(PERMISSIONS.MANAGE_EXAMS),
  );

  const yearsQuery = useQuery(academicYearsQueryOptions());
  const periodsQuery = useQuery(examPeriodsQueryOptions());
  const sectionsQuery = useQuery(sectionsQueryOptions());
  const termsQuery = useQuery(academicTermsQueryOptions(periodYearId));
  const createPeriod = useCreateExamPeriod();
  const updatePeriodStatus = useUpdateExamPeriodStatus();
  const saveScores = useSaveExamScores();

  const periods = useMemo(() => periodsQuery.data ?? [], [periodsQuery.data]);

  useEffect(() => {
    if (selectedPeriodId || !periods.length) return;
    startTransition(() => {
      setSelectedPeriodId(periods[0].id);
    });
  }, [periods, selectedPeriodId]);

  const selectedPeriod = useMemo(
    () => periods.find((period) => period.id === selectedPeriodId),
    [periods, selectedPeriodId],
  );

  const assignmentsQuery = useQuery(
    examAssignmentsQueryOptions(
      selectedPeriod
        ? {
            examPeriodId: selectedPeriod.id,
            academicYearId: selectedPeriod.academicYearId,
          }
        : undefined,
    ),
  );
  const assignments = useMemo(
    () => assignmentsQuery.data ?? [],
    [assignmentsQuery.data],
  );

  useEffect(() => {
    if (!selectedPeriod) {
      startTransition(() => setSelectedAssignmentKey(undefined));
      return;
    }
    const stillExists = assignments.some(
      (assignment) => assignmentKey(assignment) === selectedAssignmentKey,
    );
    if (stillExists) return;
    startTransition(() => {
      setSelectedAssignmentKey(
        assignments[0] ? assignmentKey(assignments[0]) : undefined,
      );
    });
  }, [assignments, selectedAssignmentKey, selectedPeriod]);

  const selectedAssignment = useMemo(
    () =>
      assignments.find(
        (assignment) => assignmentKey(assignment) === selectedAssignmentKey,
      ),
    [assignments, selectedAssignmentKey],
  );
  const selectedAssignmentIds = selectedAssignment
    ? assignmentIds(selectedAssignment)
    : undefined;

  const gridQuery = useQuery(
    examScoreGridQueryOptions(
      selectedPeriod?.id,
      selectedAssignmentIds?.sectionId &&
        selectedAssignmentIds.subjectId &&
        selectedAssignmentIds.academicYearId
        ? {
            sectionId: selectedAssignmentIds.sectionId,
            subjectId: selectedAssignmentIds.subjectId,
            academicYearId: selectedAssignmentIds.academicYearId,
            academicTermId: selectedAssignmentIds.academicTermId ?? undefined,
          }
        : undefined,
    ),
  );
  const missingScoresQuery = useQuery({
    ...examMissingScoresQueryOptions(selectedPeriod?.id),
    enabled: Boolean(selectedPeriod?.id && canManageExams),
  });

  const roster = useMemo(() => gridQuery.data?.roster ?? [], [gridQuery.data]);
  const scores = useMemo(() => gridQuery.data?.scores ?? [], [gridQuery.data]);
  const canEdit = Boolean(gridQuery.data?.canEdit);
  const maxScore = toNumber(selectedPeriod?.maxScore) ?? 100;
  const periodStatus = String(selectedPeriod?.examStatus ?? "DRAFT");
  const statusLabel = STATUS_LABELS[periodStatus] ?? periodStatus;

  useEffect(() => {
    const existingByStudent = new Map(
      scores.map((score) => [score.studentId, score]),
    );
    const next: Record<string, number | undefined> = {};
    for (const enrollment of roster) {
      next[enrollment.studentId] = toNumber(
        existingByStudent.get(enrollment.studentId)?.score,
      );
    }
    startTransition(() => {
      setScoresByStudent(next);
    });
  }, [roster, scores]);

  const scoreSummary = useMemo(() => {
    const numericScores = Object.values(scoresByStudent).filter(
      (score): score is number => typeof score === "number",
    );
    const total = numericScores.reduce((sum, score) => sum + score, 0);
    return {
      graded: numericScores.length,
      missing: Math.max(roster.length - numericScores.length, 0),
      average: numericScores.length ? total / numericScores.length : 0,
    };
  }, [roster.length, scoresByStudent]);

  const openPeriodModal = () => {
    const currentYear = yearsQuery.data?.find((year) => year.isCurrent);
    const firstYear = currentYear ?? yearsQuery.data?.[0];
    form.setFieldsValue({
      academicYearId: firstYear?.id,
      dateRange: [dayjs(), dayjs().add(5, "day")],
      maxScore: 100,
      sectionIds: [],
    });
    setPeriodYearId(firstYear?.id);
    startTransition(() => setIsPeriodModalOpen(true));
  };

  const createExamPeriod = async () => {
    try {
      const values = await form.validateFields();
      const period = await createPeriod.mutateAsync({
        name: values.name,
        academicYearId: values.academicYearId,
        academicTermId: values.academicTermId ?? undefined,
        startDate: values.dateRange[0].format("YYYY-MM-DD"),
        endDate: values.dateRange[1].format("YYYY-MM-DD"),
        maxScore: values.maxScore,
        examStatus: "OPEN",
        sectionIds: values.sectionIds,
      });
      message.success("Exam period created.");
      startTransition(() => {
        setSelectedPeriodId(period.id);
        setIsPeriodModalOpen(false);
      });
      form.resetFields();
    } catch (error) {
      if (error && typeof error === "object" && "errorFields" in error) return;
      message.error(getApiErrorMessage(error, "Could not create exam period."));
    }
  };

  const changePeriodStatus = async (examStatus: ExamPeriodStatus) => {
    if (!selectedPeriod) return;
    try {
      await updatePeriodStatus.mutateAsync({
        examPeriodId: selectedPeriod.id,
        examStatus,
      });
      message.success(`Exam period marked ${examStatus.toLowerCase()}.`);
    } catch (error) {
      message.error(getApiErrorMessage(error, "Could not update exam period."));
    }
  };

  const saveGridScores = async () => {
    if (
      !selectedPeriod ||
      !selectedAssignmentIds?.sectionId ||
      !selectedAssignmentIds.subjectId ||
      !selectedAssignmentIds.academicYearId ||
      !canEdit
    ) {
      return;
    }
    try {
      await saveScores.mutateAsync({
        examPeriodId: selectedPeriod.id,
        sectionId: selectedAssignmentIds.sectionId,
        subjectId: selectedAssignmentIds.subjectId,
        academicYearId: selectedAssignmentIds.academicYearId,
        academicTermId: selectedAssignmentIds.academicTermId ?? undefined,
        scores: roster.map((enrollment) => {
          const score = scoresByStudent[enrollment.studentId];
          return typeof score === "number"
            ? { studentId: enrollment.studentId, score }
            : { studentId: enrollment.studentId };
        }),
      });
      message.success("Exam scores saved.");
    } catch (error) {
      message.error(getApiErrorMessage(error, "Could not save exam scores."));
    }
  };

  const emptyTableMessage = gridQuery.isError
    ? getApiErrorMessage(gridQuery.error, "Could not load exam scores.")
    : gridQuery.data?.meta?.rosterEmpty
      ? (gridQuery.data.meta.hint ??
        "No students enrolled for this section and year.")
      : selectedPeriod
        ? "Select a subject section to load students"
        : "Create or select an exam period first";

  const recordLabel =
    roster.length === 0
      ? "No records"
      : roster.length === 1
        ? "Showing 1 to 1 of 1 records"
        : `Showing 1 to ${roster.length} of ${roster.length} records`;

  return (
    <div className="exams-page">
      <header className="exams-page__header">
        <div>
          <h1 className="exams-page__title">Formal Exams</h1>
          <p className="exams-page__subtitle">
            Create official exam periods and enter locked, report-card-ready
            scores by subject section.
          </p>
        </div>
        <div className="exams-page__header-actions">
          {canManageExams ? (
            <button
              type="button"
              className="exams-page__btn"
              onClick={openPeriodModal}
            >
              <PlusOutlined />
              New exam period
            </button>
          ) : null}
          <button
            type="button"
            className="exams-page__btn exams-page__btn--primary"
            disabled={!selectedPeriod || !roster.length || !canEdit}
            onClick={saveGridScores}
          >
            <SaveOutlined />
            {saveScores.isPending ? "Saving…" : "Save scores"}
          </button>
        </div>
      </header>

      <section className="exams-page__filter">
        {periodsQuery.isError ? (
          <div className="exams-page__alert w-full">
            {getApiErrorMessage(
              periodsQuery.error,
              "Could not load exam periods.",
            )}
          </div>
        ) : null}
        <div className="exams-page__filter-fields">
          <div className="exams-page__filter-field exams-page__filter-field--period">
            <label className="exams-page__label" htmlFor="exams-period">
              Exam Period
            </label>
            <Select
              id="exams-period"
              className="exams-page__select w-full"
              loading={periodsQuery.isPending}
              placeholder="Select exam period"
              value={selectedPeriodId}
              onChange={(value) => {
                startTransition(() => {
                  setSelectedPeriodId(value);
                  setSelectedAssignmentKey(undefined);
                });
              }}
              options={periods.map((period) => ({
                value: period.id,
                label: `${period.name} - ${period.academicYear?.name ?? "Year"}`,
              }))}
            />
          </div>
          <div className="exams-page__filter-field exams-page__filter-field--section">
            <label className="exams-page__label" htmlFor="exams-section">
              Subject Section
            </label>
            <Select
              id="exams-section"
              className="exams-page__select w-full"
              loading={assignmentsQuery.isFetching}
              placeholder="Select subject section"
              value={selectedAssignmentKey}
              onChange={(value) => {
                startTransition(() => setSelectedAssignmentKey(value));
              }}
              options={assignments.map((assignment) => ({
                value: assignmentKey(assignment),
                label: assignmentLabel(assignment),
              }))}
            />
          </div>
        </div>
        {selectedPeriod ? (
          <div className="exams-page__filter-actions">
            <span className="exams-page__status-pill">
              <LockOutlined />
              {statusLabel}
            </span>
            {canManageExams ? (
              <>
                {periodStatus === "LOCKED" ? (
                  <Popconfirm
                    title="Unlock this exam period?"
                    description="Teachers will be able to edit scores again."
                    okButtonProps={{ loading: updatePeriodStatus.isPending }}
                    onConfirm={() => changePeriodStatus("OPEN")}
                  >
                    <button
                      type="button"
                      className="exams-page__btn exams-page__btn--sm"
                      disabled={updatePeriodStatus.isPending}
                    >
                      Unlock
                    </button>
                  </Popconfirm>
                ) : periodStatus === "OPEN" ? (
                  <Popconfirm
                    title="Lock this exam period?"
                    description="Teachers cannot edit scores after locking."
                    okButtonProps={{ loading: updatePeriodStatus.isPending }}
                    onConfirm={() => changePeriodStatus("LOCKED")}
                  >
                    <button
                      type="button"
                      className="exams-page__btn exams-page__btn--sm"
                      disabled={updatePeriodStatus.isPending}
                    >
                      Lock
                    </button>
                  </Popconfirm>
                ) : null}
                {periodStatus !== "PUBLISHED" ? (
                  <Popconfirm
                    title="Publish this exam period?"
                    description="Published scores are ready for report cards."
                    okButtonProps={{ loading: updatePeriodStatus.isPending }}
                    onConfirm={() => changePeriodStatus("PUBLISHED")}
                  >
                    <button
                      type="button"
                      className="exams-page__btn exams-page__btn--sm"
                      disabled={updatePeriodStatus.isPending}
                    >
                      Publish
                    </button>
                  </Popconfirm>
                ) : null}
              </>
            ) : null}
          </div>
        ) : null}
      </section>

      <section className="exams-page__summary">
        <div className="exams-page__stat">
          <span className="exams-page__stat-label">Total Students</span>
          <span className="exams-page__stat-value">{roster.length}</span>
        </div>
        <div className="exams-page__stat">
          <span className="exams-page__stat-label">Entered</span>
          <span className="exams-page__stat-value">{scoreSummary.graded}</span>
        </div>
        <div className="exams-page__stat">
          <span className="exams-page__stat-label">Missing</span>
          <span className="exams-page__stat-value">{scoreSummary.missing}</span>
        </div>
        <div className="exams-page__stat">
          <span className="exams-page__stat-label">Average</span>
          <span className="exams-page__stat-value">
            {scoreSummary.average.toFixed(1)}
            {selectedPeriod ? (
              <span className="exams-page__stat-suffix"> / {maxScore}</span>
            ) : null}
          </span>
        </div>
      </section>

      {!canEdit && selectedPeriod && selectedAssignment ? (
        <div className="exams-page__info-banner">
          <InfoCircleOutlined className="exams-page__info-icon" />
          <p className="m-0">
            You can view these exam scores, but only the assigned teacher or
            exam admin can edit them while the exam period is open.
          </p>
        </div>
      ) : null}

      {canManageExams && selectedPeriod && missingScoresQuery.data ? (
        <section className="exams-page__panel">
          <div className="exams-page__panel-head">
            <h2 className="exams-page__panel-title">Missing scores report</h2>
          </div>
          <div className="exams-page__summary">
            <div className="exams-page__stat">
              <span className="exams-page__stat-label">Incomplete grids</span>
              <span className="exams-page__stat-value">
                {missingScoresQuery.data.summary.incompleteGrids}
              </span>
            </div>
            <div className="exams-page__stat">
              <span className="exams-page__stat-label">Missing scores</span>
              <span className="exams-page__stat-value">
                {missingScoresQuery.data.summary.totalMissing}
              </span>
            </div>
            <div className="exams-page__stat">
              <span className="exams-page__stat-label">Complete grids</span>
              <span className="exams-page__stat-value">
                {missingScoresQuery.data.summary.completeGrids}
              </span>
            </div>
          </div>
          {missingScoresQuery.data.grids
            .filter((grid) => grid.missingCount > 0)
            .map((grid) => (
              <div key={`${grid.sectionId}:${grid.subjectId}`} className="exams-page__alert">
                <strong>
                  {sectionLabel(grid.section)} · {grid.subject?.name ?? "Subject"}
                </strong>
                <span>
                  {" "}
                  — {grid.missingCount} missing (
                  {grid.missingStudents
                    .slice(0, 5)
                    .map((student) =>
                      `${student.firstName ?? ""} ${student.lastName ?? ""}`.trim(),
                    )
                    .filter(Boolean)
                    .join(", ")}
                  {grid.missingStudents.length > 5 ? "…" : ""})
                </span>
              </div>
            ))}
        </section>
      ) : null}

      <section className="exams-page__panel">
        <div className="exams-page__panel-head">
          <h2 className="exams-page__panel-title">Exam Scores</h2>
        </div>
        <div className="exams-page__table-wrap">
          {gridQuery.isFetching && !roster.length ? (
            <div className="exams-page__loading">
              <Spin />
            </div>
          ) : roster.length === 0 ? (
            <div className="exams-page__empty">{emptyTableMessage}</div>
          ) : (
            <table className="exams-page__table">
              <thead>
                <tr>
                  <th style={{ width: "50%" }}>Student</th>
                  <th style={{ width: "25%" }}>Official exam score</th>
                  <th style={{ width: "25%" }}>Result</th>
                </tr>
              </thead>
              <tbody>
                {roster.map((enrollment) => {
                  const score = scoresByStudent[enrollment.studentId];
                  const isGraded = typeof score === "number";
                  return (
                    <tr key={enrollment.studentId}>
                      <td>
                        <div className="exams-page__student">
                          <span className="exams-page__avatar">
                            {studentInitials(enrollment.student)}
                          </span>
                          <span className="exams-page__student-name">
                            {personName(enrollment.student)}
                          </span>
                        </div>
                      </td>
                      <td>
                        <InputNumber
                          className="exams-page__score-input"
                          min={0}
                          max={maxScore}
                          precision={2}
                          disabled={!canEdit}
                          value={score}
                          onChange={(value) => {
                            startTransition(() => {
                              setScoresByStudent((current) => ({
                                ...current,
                                [enrollment.studentId]:
                                  typeof value === "number"
                                    ? value
                                    : undefined,
                              }));
                            });
                          }}
                        />
                      </td>
                      <td>
                        {isGraded ? (
                          <span className="exams-page__result-badge">
                            <span className="exams-page__result-score">
                              {score.toFixed(1)}
                            </span>
                            <span className="exams-page__result-max">
                              / {maxScore}
                            </span>
                          </span>
                        ) : (
                          <span className="exams-page__result-badge exams-page__result-badge--missing">
                            Missing
                          </span>
                        )}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          )}
        </div>
        {roster.length > 0 ? (
          <div className="exams-page__table-foot">
            <span>{recordLabel}</span>
          </div>
        ) : null}
      </section>

      <Modal
        title="Create exam period"
        open={isPeriodModalOpen}
        okText="Create period"
        confirmLoading={createPeriod.isPending}
        onOk={createExamPeriod}
        onCancel={() => startTransition(() => setIsPeriodModalOpen(false))}
        destroyOnHidden
      >
        <Form
          form={form}
          layout="vertical"
          className="mt-4"
          initialValues={{
            dateRange: [dayjs(), dayjs().add(5, "day")],
            maxScore: 100,
            sectionIds: [],
          }}
        >
          <Form.Item
            name="name"
            label="Exam name"
            rules={[{ required: true, message: "Enter exam name" }]}
          >
            <Input placeholder="Midterm Exam" />
          </Form.Item>
          <div className="grid gap-3 md:grid-cols-2">
            <Form.Item
              name="academicYearId"
              label="Academic year"
              rules={[{ required: true, message: "Select academic year" }]}
            >
              <Select
                loading={yearsQuery.isFetching}
                options={(yearsQuery.data ?? []).map((year) => ({
                  value: year.id,
                  label: year.name,
                }))}
                onChange={(value) => {
                  startTransition(() => setPeriodYearId(value));
                  form.setFieldValue("academicTermId", undefined);
                }}
              />
            </Form.Item>
            <Form.Item name="academicTermId" label="Academic term">
              <Select
                allowClear
                loading={termsQuery.isFetching}
                options={(termsQuery.data ?? []).map((term) => ({
                  value: term.id,
                  label: term.name,
                }))}
              />
            </Form.Item>
          </div>
          <div className="grid gap-3 md:grid-cols-2">
            <Form.Item
              name="dateRange"
              label="Exam date range"
              rules={[{ required: true, message: "Select exam dates" }]}
            >
              <RangePicker className="w-full" />
            </Form.Item>
            <Form.Item
              name="maxScore"
              label="Maximum score"
              rules={[{ required: true, message: "Enter maximum score" }]}
            >
              <InputNumber min={1} precision={2} className="w-full" />
            </Form.Item>
          </div>
          <Form.Item
            name="sectionIds"
            label="Included sections"
            rules={[{ required: true, message: "Select at least one section" }]}
          >
            <Select
              mode="multiple"
              loading={sectionsQuery.isFetching}
              placeholder="Select sections included in this exam"
              options={(sectionsQuery.data ?? []).map((section) => ({
                value: section.id,
                label: sectionLabel(section),
              }))}
            />
          </Form.Item>
        </Form>
      </Modal>
    </div>
  );
}
