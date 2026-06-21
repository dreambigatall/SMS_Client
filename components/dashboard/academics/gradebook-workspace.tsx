"use client";

import "./gradebook-workspace.css";
import { getApiErrorCode, getApiErrorMessage } from "@/lib/api-error";
import {
  useCreateAssessment,
  useDeleteAssessment,
  useSaveAssessmentScores,
  useUpdateAssessment,
} from "@/store/serverstate/server/academics/mutation";
import {
  assessmentGridQueryOptions,
  assessmentsQueryOptions,
  academicTermsQueryOptions,
  gradebookAssignmentsQueryOptions,
} from "@/store/serverstate/server/academics/queries";
import type {
  Assessment,
  AssessmentType,
  GradebookAssignment,
  SectionEnrollment,
} from "@/store/serverstate/server/academics/types";
import {
  DeleteOutlined,
  EditOutlined,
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
  Tooltip,
} from "antd";
import dayjs from "dayjs";
import { startTransition, useEffect, useMemo, useState } from "react";

const ASSESSMENT_TYPES: { value: AssessmentType; label: string }[] = [
  { value: "QUIZ", label: "Quiz" },
  { value: "ASSIGNMENT", label: "Assignment" },
  { value: "HOMEWORK", label: "Homework" },
  { value: "CLASSWORK", label: "Classwork" },
  { value: "PROJECT", label: "Project" },
];

type AssessmentFormValues = {
  title: string;
  assessmentType: AssessmentType;
  assessmentDate: dayjs.Dayjs;
  maxScore: number;
  academicTermId?: string;
};

type AssessmentModalMode = "create" | "edit";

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
  const name = personName(student);
  return name.slice(0, 2).toUpperCase();
}

function assignmentKey(assignment: GradebookAssignment) {
  const ids = assignmentIds(assignment);
  return [
    ids.sectionId,
    ids.subjectId,
    ids.academicYearId,
    ids.academicTermId ?? "",
  ].join(":");
}

function assignmentLabel(assignment: GradebookAssignment) {
  const section = assignment.section;
  const ids = assignmentIds(assignment);
  const className = section?.classLevel?.name;
  const stream = section?.stream?.name;
  const sectionName = section?.name ?? ids.sectionId;
  const subjectName = assignment.subject?.name ?? ids.subjectId;
  const term = assignment.academicTerm?.name;
  return [className, stream, sectionName, subjectName, term]
    .filter(Boolean)
    .join(" - ");
}

function assignmentIds(assignment: GradebookAssignment) {
  return {
    sectionId: assignment.sectionId ?? assignment.section?.id,
    subjectId: assignment.subjectId ?? assignment.subject?.id,
    academicYearId: assignment.academicYearId ?? assignment.academicYear?.id,
    academicTermId: assignment.academicTermId ?? assignment.academicTerm?.id,
  };
}

function assessmentLabel(assessment: Assessment) {
  return `${assessment.title} (${dayjs(assessment.assessmentDate).format(
    "MMM D",
  )})`;
}

function toNumber(value: number | string | null | undefined) {
  if (value === null || value === undefined || value === "") return undefined;
  const n = Number(value);
  return Number.isFinite(n) ? n : undefined;
}

function assessmentHasSavedScores(
  scores: { id?: string; gradedAt?: string | null }[],
) {
  return scores.some((score) => Boolean(score.id || score.gradedAt));
}

export function GradebookWorkspace() {
  const { message } = App.useApp();
  const [form] = Form.useForm<AssessmentFormValues>();
  const [selectedAssignmentKey, setSelectedAssignmentKey] = useState<string>();
  const [selectedAssessmentId, setSelectedAssessmentId] = useState<string>();
  const [gradebookTermId, setGradebookTermId] = useState<string>();
  const [assessmentModalMode, setAssessmentModalMode] =
    useState<AssessmentModalMode>("create");
  const [isAssessmentModalOpen, setIsAssessmentModalOpen] = useState(false);
  const [scoresByStudent, setScoresByStudent] = useState<
    Record<string, number | undefined>
  >({});

  const assignmentsQuery = useQuery(gradebookAssignmentsQueryOptions());
  const assignments = useMemo(
    () => assignmentsQuery.data ?? [],
    [assignmentsQuery.data],
  );

  useEffect(() => {
    if (selectedAssignmentKey || !assignments.length) return;
    startTransition(() => {
      setSelectedAssignmentKey(assignmentKey(assignments[0]));
    });
  }, [assignments, selectedAssignmentKey]);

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

  const termsQuery = useQuery(
    academicTermsQueryOptions(selectedAssignmentIds?.academicYearId),
  );

  const defaultTermId = useMemo(() => {
    if (selectedAssignmentIds?.academicTermId) {
      return selectedAssignmentIds.academicTermId;
    }
    const terms = termsQuery.data ?? [];
    return (
      terms.find((term) => term.isCurrent)?.id ??
      gradebookTermId ??
      terms[0]?.id
    );
  }, [gradebookTermId, selectedAssignmentIds?.academicTermId, termsQuery.data]);

  useEffect(() => {
    if (selectedAssignmentIds?.academicTermId || !termsQuery.data?.length) return;
    const current =
      termsQuery.data.find((term) => term.isCurrent) ?? termsQuery.data[0];
    if (!current) return;
    startTransition(() => {
      setGradebookTermId((prev) => prev ?? current.id);
    });
  }, [selectedAssignmentIds?.academicTermId, termsQuery.data]);

  const effectiveTermId =
    selectedAssignmentIds?.academicTermId ?? gradebookTermId ?? defaultTermId;

  const assessmentsQuery = useQuery(
    assessmentsQueryOptions(
      selectedAssignmentIds?.sectionId &&
        selectedAssignmentIds.subjectId &&
        selectedAssignmentIds.academicYearId
        ? {
            sectionId: selectedAssignmentIds.sectionId,
            subjectId: selectedAssignmentIds.subjectId,
            academicYearId: selectedAssignmentIds.academicYearId,
            academicTermId: effectiveTermId ?? undefined,
          }
        : undefined,
    ),
  );
  const assessments = useMemo(
    () => assessmentsQuery.data ?? [],
    [assessmentsQuery.data],
  );

  useEffect(() => {
    if (!selectedAssignment) {
      startTransition(() => {
        setSelectedAssessmentId(undefined);
      });
      return;
    }
    const selectedStillExists = assessments.some(
      (assessment) => assessment.id === selectedAssessmentId,
    );
    if (selectedStillExists) return;
    startTransition(() => {
      setSelectedAssessmentId(assessments[0]?.id);
    });
  }, [assessments, selectedAssessmentId, selectedAssignment]);

  const gridQuery = useQuery(assessmentGridQueryOptions(selectedAssessmentId));
  const createAssessment = useCreateAssessment();
  const updateAssessment = useUpdateAssessment();
  const deleteAssessment = useDeleteAssessment();
  const saveScores = useSaveAssessmentScores();

  const roster = useMemo(() => gridQuery.data?.roster ?? [], [gridQuery.data]);
  const scores = useMemo(() => gridQuery.data?.scores ?? [], [gridQuery.data]);
  const activeAssessment = gridQuery.data?.assessment;
  const maxScore = toNumber(activeAssessment?.maxScore) ?? 100;
  const canEdit = Boolean(gridQuery.data?.canEdit);
  const canDeleteAssessment =
    canEdit &&
    Boolean(activeAssessment) &&
    !assessmentHasSavedScores(scores);

  useEffect(() => {
    const next: Record<string, number | undefined> = {};
    const existingByStudent = new Map(
      scores.map((score) => [score.studentId, score]),
    );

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

  const openCreateAssessmentModal = () => {
    form.setFieldsValue({
      assessmentType: "QUIZ",
      assessmentDate: dayjs(),
      maxScore: 100,
      academicTermId: effectiveTermId,
    });
    startTransition(() => {
      setAssessmentModalMode("create");
      setIsAssessmentModalOpen(true);
    });
  };

  const openEditAssessmentModal = () => {
    if (!activeAssessment) return;
    form.setFieldsValue({
      title: activeAssessment.title,
      assessmentType: activeAssessment.assessmentType,
      assessmentDate: dayjs(activeAssessment.assessmentDate),
      maxScore: toNumber(activeAssessment.maxScore) ?? 100,
      academicTermId: activeAssessment.academicTermId ?? effectiveTermId,
    });
    startTransition(() => {
      setAssessmentModalMode("edit");
      setIsAssessmentModalOpen(true);
    });
  };

  const submitAssessmentModal = async () => {
    try {
      const values = await form.validateFields();

      if (assessmentModalMode === "edit") {
        if (!activeAssessment) return;
        await updateAssessment.mutateAsync({
          assessmentId: activeAssessment.id,
          title: values.title,
          assessmentType: values.assessmentType,
          assessmentDate: values.assessmentDate.format("YYYY-MM-DD"),
          maxScore: values.maxScore,
          academicTermId: values.academicTermId ?? null,
        });
        message.success("Assessment updated.");
        startTransition(() => {
          setIsAssessmentModalOpen(false);
        });
        form.resetFields();
        return;
      }

      if (
        !selectedAssignmentIds?.sectionId ||
        !selectedAssignmentIds.subjectId ||
        !selectedAssignmentIds.academicYearId
      ) {
        message.error("Selected class is missing gradebook setup IDs.");
        return;
      }

      const assessment = await createAssessment.mutateAsync({
        sectionId: selectedAssignmentIds.sectionId,
        subjectId: selectedAssignmentIds.subjectId,
        academicYearId: selectedAssignmentIds.academicYearId,
        academicTermId: values.academicTermId ?? effectiveTermId ?? undefined,
        title: values.title,
        assessmentType: values.assessmentType,
        assessmentDate: values.assessmentDate.format("YYYY-MM-DD"),
        maxScore: values.maxScore,
      });
      message.success("Assessment created.");
      startTransition(() => {
        setSelectedAssessmentId(assessment.id);
        setIsAssessmentModalOpen(false);
      });
      form.resetFields();
    } catch (error) {
      if (error && typeof error === "object" && "errorFields" in error) return;
      const fallback =
        assessmentModalMode === "edit"
          ? "Could not update assessment."
          : "Could not create assessment.";
      message.error(getApiErrorMessage(error, fallback));
    }
  };

  const removeAssessment = async () => {
    if (!activeAssessment || !canDeleteAssessment) return;
    try {
      await deleteAssessment.mutateAsync(activeAssessment.id);
      message.success("Assessment deleted.");
      startTransition(() => {
        setSelectedAssessmentId(undefined);
      });
    } catch (error) {
      const code = getApiErrorCode(error);
      if (code === "DEPENDENCY_EXISTS") {
        message.error(
          getApiErrorMessage(
            error,
            "Cannot delete — scores already saved for this assessment.",
          ),
        );
        return;
      }
      message.error(getApiErrorMessage(error, "Could not delete assessment."));
    }
  };

  const saveGridScores = async () => {
    if (!activeAssessment || !canEdit) return;
    try {
      await saveScores.mutateAsync({
        assessmentId: activeAssessment.id,
        scores: roster.map((enrollment) => {
          const score = scoresByStudent[enrollment.studentId];
          return typeof score === "number"
            ? { studentId: enrollment.studentId, score }
            : { studentId: enrollment.studentId };
        }),
      });
      message.success("Scores saved.");
    } catch (error) {
      message.error(getApiErrorMessage(error, "Could not save scores."));
    }
  };

  const emptyTableMessage = gridQuery.isError
    ? getApiErrorMessage(
        gridQuery.error,
        "Could not load assessment scores.",
      )
    : gridQuery.data?.meta?.rosterEmpty
      ? (gridQuery.data.meta.hint ??
        "No students enrolled for this section and year.")
      : selectedAssessmentId
        ? "No enrolled students found for this assessment"
        : "Create or select an assessment to load the score grid";

  return (
    <div className="gradebook-page">
      <header className="gradebook-page__header">
        <div>
          <h1 className="gradebook-page__title">Gradebook</h1>
          <p className="gradebook-page__subtitle">
            Manage student assessments, track performance, and record scores.
          </p>
        </div>
        <div className="gradebook-page__header-actions">
          <button
            type="button"
            className="gradebook-page__btn gradebook-page__btn--ghost"
            disabled={!selectedAssignment}
            onClick={openCreateAssessmentModal}
          >
            <PlusOutlined />
            Add Assessment
          </button>
          <button
            type="button"
            className="gradebook-page__btn gradebook-page__btn--primary"
            disabled={!activeAssessment || !roster.length || !canEdit}
            onClick={saveGridScores}
          >
            <SaveOutlined />
            {saveScores.isPending ? "Saving…" : "Save scores"}
          </button>
        </div>
      </header>

      <section className="gradebook-page__filter">
        {assignmentsQuery.isError ? (
          <div className="gradebook-page__alert gradebook-page__alert--error w-full">
            {getApiErrorMessage(
              assignmentsQuery.error,
              "Could not load your gradebook assignments.",
            )}
          </div>
        ) : null}
        <div className="gradebook-page__filter-fields">
          <div className="gradebook-page__filter-field">
            <label className="gradebook-page__label" htmlFor="gradebook-class">
              Class
            </label>
            <Select
              id="gradebook-class"
              className="gradebook-page__select w-full"
              loading={assignmentsQuery.isPending}
              placeholder="Select class and subject"
              value={selectedAssignmentKey}
              onChange={(value) => {
                startTransition(() => {
                  setSelectedAssignmentKey(value);
                  setSelectedAssessmentId(undefined);
                });
              }}
              options={assignments.map((assignment) => ({
                value: assignmentKey(assignment),
                label: assignmentLabel(assignment),
              }))}
            />
          </div>
          {!selectedAssignmentIds?.academicTermId ? (
            <div className="gradebook-page__filter-field">
              <label className="gradebook-page__label" htmlFor="gradebook-term">
                Academic term
              </label>
              <Select
                id="gradebook-term"
                className="gradebook-page__select w-full"
                loading={termsQuery.isFetching}
                placeholder="Select term"
                value={gradebookTermId ?? defaultTermId}
                onChange={(value) => {
                  startTransition(() => {
                    setGradebookTermId(value);
                    setSelectedAssessmentId(undefined);
                  });
                }}
                options={(termsQuery.data ?? []).map((term) => ({
                  value: term.id,
                  label: term.name,
                }))}
              />
            </div>
          ) : null}
          <div className="gradebook-page__filter-field">
            <label
              className="gradebook-page__label"
              htmlFor="gradebook-assessment"
            >
              Assessment
            </label>
            <Select
              id="gradebook-assessment"
              className="gradebook-page__select w-full"
              loading={assessmentsQuery.isFetching}
              placeholder="Select assessment"
              value={selectedAssessmentId}
              onChange={(value) => {
                startTransition(() => {
                  setSelectedAssessmentId(value);
                });
              }}
              options={assessments.map((assessment) => ({
                value: assessment.id,
                label: assessmentLabel(assessment),
              }))}
            />
          </div>
        </div>
        <button
          type="button"
          className="gradebook-page__btn gradebook-page__btn--ghost"
          disabled={!selectedAssignment}
          onClick={openCreateAssessmentModal}
        >
          <PlusOutlined />
          New
        </button>
      </section>

      <section className="gradebook-page__summary">
        <div className="gradebook-page__stat">
          <span className="gradebook-page__stat-label">Total Students</span>
          <span className="gradebook-page__stat-value">{roster.length}</span>
        </div>
        <div className="gradebook-page__stat">
          <span className="gradebook-page__stat-label">Graded</span>
          <span className="gradebook-page__stat-value">
            {scoreSummary.graded}
          </span>
        </div>
        <div className="gradebook-page__stat">
          <span className="gradebook-page__stat-label">Class Average</span>
          <span className="gradebook-page__stat-value">
            {scoreSummary.average.toFixed(1)}
            {activeAssessment ? (
              <span className="gradebook-page__stat-suffix"> / {maxScore}</span>
            ) : null}
          </span>
        </div>
        <div className="gradebook-page__stat">
          <span className="gradebook-page__stat-label">Missing Scores</span>
          <span className="gradebook-page__stat-value">
            {scoreSummary.missing}
          </span>
        </div>
      </section>

      <section className="gradebook-page__panel">
        {activeAssessment ? (
          <div className="gradebook-page__detail">
            <div className="min-w-0">
              <h2 className="gradebook-page__detail-title">
                {activeAssessment.title}
              </h2>
              <div className="gradebook-page__badges">
                <span className="gradebook-page__badge gradebook-page__badge--type">
                  {activeAssessment.assessmentType}
                </span>
                <span className="gradebook-page__badge gradebook-page__badge--date">
                  {dayjs(activeAssessment.assessmentDate).format(
                    "MMM D, YYYY",
                  )}
                </span>
                <span className="gradebook-page__badge gradebook-page__badge--max">
                  Max {maxScore}
                </span>
                {!canEdit ? (
                  <span className="gradebook-page__badge gradebook-page__badge--view-only">
                    View only
                  </span>
                ) : null}
              </div>
            </div>
            {canEdit ? (
              <div className="gradebook-page__detail-actions">
                <button
                  type="button"
                  className="gradebook-page__btn gradebook-page__btn--ghost gradebook-page__btn--sm"
                  onClick={openEditAssessmentModal}
                >
                  <EditOutlined />
                  Edit
                </button>
                {canDeleteAssessment ? (
                  <Popconfirm
                    title="Delete this assessment?"
                    description="This cannot be undone. Only assessments without saved scores can be deleted."
                    okButtonProps={{
                      danger: true,
                      loading: deleteAssessment.isPending,
                    }}
                    onConfirm={removeAssessment}
                  >
                    <button
                      type="button"
                      className="gradebook-page__btn gradebook-page__btn--danger gradebook-page__btn--sm"
                      disabled={deleteAssessment.isPending}
                    >
                      <DeleteOutlined />
                      Delete
                    </button>
                  </Popconfirm>
                ) : (
                  <Tooltip title="Cannot delete — scores already saved for this assessment.">
                    <button
                      type="button"
                      className="gradebook-page__btn gradebook-page__btn--danger gradebook-page__btn--sm"
                      disabled
                    >
                      <DeleteOutlined />
                      Delete
                    </button>
                  </Tooltip>
                )}
              </div>
            ) : null}
          </div>
        ) : null}

        {!canEdit && activeAssessment ? (
          <div className="gradebook-page__alert">
            You can view this gradebook, but only the assigned teacher or
            gradebook admin can enter scores.
          </div>
        ) : null}

        <div className="gradebook-page__table-wrap">
          {gridQuery.isFetching && !roster.length ? (
            <div className="gradebook-page__loading">
              <Spin />
            </div>
          ) : roster.length === 0 ? (
            <div className="gradebook-page__empty">{emptyTableMessage}</div>
          ) : (
            <table className="gradebook-page__table">
              <thead>
                <tr>
                  <th style={{ width: "40%" }}>Student</th>
                  <th style={{ width: "25%" }}>Assessment Score</th>
                  <th style={{ width: "20%" }}>Result</th>
                  <th className="gradebook-page__th-right" style={{ width: "15%" }}>
                    Status
                  </th>
                </tr>
              </thead>
              <tbody>
                {roster.map((enrollment) => {
                  const score = scoresByStudent[enrollment.studentId];
                  const isGraded = typeof score === "number";
                  return (
                    <tr key={enrollment.studentId}>
                      <td>
                        <div className="gradebook-page__student">
                          <span className="gradebook-page__avatar">
                            {studentInitials(enrollment.student)}
                          </span>
                          <div>
                            <div className="gradebook-page__student-name">
                              {personName(enrollment.student)}
                            </div>
                            <div className="gradebook-page__student-id">
                              ID:{" "}
                              {enrollment.student?.admissionNumber ??
                                "No admission number"}
                            </div>
                          </div>
                        </div>
                      </td>
                      <td>
                        <InputNumber
                          className="gradebook-page__score-input"
                          min={0}
                          max={maxScore}
                          precision={2}
                          disabled={!canEdit}
                          placeholder={`0 - ${maxScore}`}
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
                          <span className="gradebook-page__result-value">
                            <span className="gradebook-page__result-score">
                              {score}
                            </span>
                            <span className="gradebook-page__result-max">
                              / {maxScore}
                            </span>
                          </span>
                        ) : (
                          <span className="gradebook-page__result-max">—</span>
                        )}
                      </td>
                      <td className="gradebook-page__td-right">
                        <span
                          className={`gradebook-page__status-badge ${
                            isGraded
                              ? "gradebook-page__status-badge--graded"
                              : "gradebook-page__status-badge--missing"
                          }`}
                        >
                          {isGraded ? "Graded" : "Not graded"}
                        </span>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          )}
        </div>
      </section>

      <Modal
        title={
          assessmentModalMode === "edit"
            ? "Edit assessment"
            : "Add new assessment"
        }
        open={isAssessmentModalOpen}
        okText={
          assessmentModalMode === "edit"
            ? "Save changes"
            : "Create assessment"
        }
        confirmLoading={
          assessmentModalMode === "edit"
            ? updateAssessment.isPending
            : createAssessment.isPending
        }
        onOk={submitAssessmentModal}
        onCancel={() => {
          startTransition(() => {
            setIsAssessmentModalOpen(false);
          });
        }}
        destroyOnHidden
      >
        <Form
          form={form}
          layout="vertical"
          className="mt-4"
          initialValues={{
            assessmentType: "QUIZ",
            assessmentDate: dayjs(),
            maxScore: 100,
          }}
        >
          <Form.Item
            name="title"
            label="Assessment name"
            rules={[
              { required: true, message: "Enter assessment name" },
              { max: 120, message: "Name must be 120 characters or fewer" },
            ]}
          >
            <Input placeholder="Pop Quiz: Fractions" />
          </Form.Item>
          <Form.Item
            name="academicTermId"
            label="Academic term"
            rules={[{ required: true, message: "Select academic term" }]}
          >
            <Select
              loading={termsQuery.isFetching}
              disabled={Boolean(selectedAssignmentIds?.academicTermId)}
              options={(termsQuery.data ?? []).map((term) => ({
                value: term.id,
                label: term.name,
              }))}
            />
          </Form.Item>
          <div className="grid gap-3 md:grid-cols-2">
            <Form.Item
              name="assessmentType"
              label="Type"
              rules={[{ required: true, message: "Select type" }]}
            >
              <Select options={ASSESSMENT_TYPES} />
            </Form.Item>
            <Form.Item
              name="assessmentDate"
              label="Date"
              rules={[{ required: true, message: "Select date" }]}
            >
              <DatePicker className="w-full" />
            </Form.Item>
          </div>
          <Form.Item
            name="maxScore"
            label="Maximum score"
            rules={[
              { required: true, message: "Enter maximum score" },
              {
                type: "number",
                min: 1,
                max: 100000,
                message: "Maximum score must be between 1 and 100,000",
              },
            ]}
          >
            <InputNumber min={1} precision={2} className="w-full" />
          </Form.Item>
        </Form>
      </Modal>
    </div>
  );
}
