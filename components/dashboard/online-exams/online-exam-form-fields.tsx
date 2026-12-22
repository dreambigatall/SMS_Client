"use client";

import {
  Form,
  FormDateTime,
  FormInput,
  FormMultiSelect,
  FormNumberInput,
  FormSelect,
  FormSwitch,
  FormTextarea,
} from "@/components/ui";
import { PERMISSIONS } from "@/lib/constants";
import {
  academicYearsQueryOptions,
  sectionsQueryOptions,
  subjectsQueryOptions,
  teacherAssignmentsMeQueryOptions,
} from "@/store/serverstate/server/academics/queries";
import {
  RESULTS_VISIBILITY_LABELS,
  type ResultsVisibility,
} from "@/store/serverstate/server/online-exams/types";
import { getSessionUser } from "@/store/uistate/user-session";
import { useQuery } from "@tanstack/react-query";
import type { FormInstance } from "antd";
import { useMemo } from "react";

/** How the date and time boxes hold a value: local time, to the minute. */
export const LOCAL_DATE_TIME = "YYYY-MM-DDTHH:mm";

export type OnlineExamFormValues = {
  title: string;
  subjectId: string;
  academicYearId: string;
  sectionIds: string[];
  /** Local times, as LOCAL_DATE_TIME. */
  opensAt: string;
  closesAt: string;
  durationMinutes: number;
  maxAttempts: number;
  resultsVisibility: ResultsVisibility;
  shuffleQuestions: boolean;
  shuffleOptions: boolean;
  instructions?: string;
};

export function useCanManageAllOnlineExams() {
  return Boolean(
    getSessionUser()?.permissions?.includes(PERMISSIONS.MANAGE_ONLINE_EXAMS),
  );
}

function sectionLabel(section?: {
  name?: string;
  classLevel?: { name?: string } | null;
  stream?: { name?: string } | null;
}) {
  return [section?.classLevel?.name, section?.stream?.name, section?.name]
    .filter(Boolean)
    .join(" · ");
}

/**
 * Subject / year / section pickers. Teachers only see the subjects and
 * sections they're assigned to; managers see everything.
 */
export function OnlineExamFormFields({
  form,
  lockStructure,
  lockOpening,
  lockClosing,
}: {
  form: FormInstance<OnlineExamFormValues>;
  /** Subject, year, sections, duration, attempts, shuffle. */
  lockStructure?: boolean;
  /** The opening time; the closing time stays editable while published. */
  lockOpening?: boolean;
  lockClosing?: boolean;
}) {
  const canManageAll = useCanManageAllOnlineExams();
  const subjectId = Form.useWatch("subjectId", form);
  const academicYearId = Form.useWatch("academicYearId", form);

  const yearsQuery = useQuery(academicYearsQueryOptions());
  const subjectsQuery = useQuery({
    ...subjectsQueryOptions(),
    enabled: canManageAll,
  });
  const sectionsQuery = useQuery({
    ...sectionsQueryOptions(),
    enabled: canManageAll,
  });
  const myAssignmentsQuery = useQuery({
    ...teacherAssignmentsMeQueryOptions(),
    enabled: !canManageAll,
  });

  const yearOptions = (yearsQuery.data ?? []).map((y) => ({
    value: y.id,
    label: y.isCurrent ? `${y.name} (current)` : y.name,
  }));

  const { subjectOptions, sectionOptions } = useMemo(() => {
    if (canManageAll) {
      return {
        subjectOptions: (subjectsQuery.data ?? []).map((s) => ({
          value: s.id,
          label: s.name,
        })),
        sectionOptions: (sectionsQuery.data ?? []).map((s) => ({
          value: s.id,
          label: sectionLabel(s),
        })),
      };
    }
    // /teacher-assignments/me returns nested relations, not flat ids.
    const mine = (myAssignmentsQuery.data ?? []).map((a) => ({
      yearId: a.academicYear?.id ?? a.academicYearId,
      subjectId: a.subject?.id ?? a.subjectId,
      subjectName: a.subject?.name ?? "Subject",
      sectionId: a.section?.id ?? a.sectionId,
      section: a.section,
    }));
    const subjects = new Map<string, string>();
    const sections = new Map<string, string>();
    for (const a of mine) {
      if (academicYearId && a.yearId !== academicYearId) continue;
      if (!a.subjectId || !a.sectionId) continue;
      subjects.set(a.subjectId, a.subjectName);
      if (!subjectId || a.subjectId === subjectId) {
        sections.set(a.sectionId, sectionLabel(a.section));
      }
    }
    return {
      subjectOptions: [...subjects].map(([value, label]) => ({ value, label })),
      sectionOptions: [...sections].map(([value, label]) => ({ value, label })),
    };
  }, [
    academicYearId,
    canManageAll,
    myAssignmentsQuery.data,
    sectionsQuery.data,
    subjectId,
    subjectsQuery.data,
  ]);

  return (
    <>
      <Form.Item
        name="title"
        label="Title"
        rules={[{ required: true, max: 160, message: "Enter a title of up to 160 characters" }]}
      >
        <FormInput placeholder="e.g. Grade 9 Algebra — Unit 3 quiz" />
      </Form.Item>
      <div className="ox-form-row">
        <Form.Item
          name="academicYearId"
          label="Academic year"
          rules={[{ required: true, message: "Choose a year" }]}
        >
          <FormSelect
            options={yearOptions}
            placeholder="Choose a year"
            disabled={lockStructure}
            onChange={() => form.setFieldValue("sectionIds", [])}
          />
        </Form.Item>
        <Form.Item
          name="subjectId"
          label="Subject"
          rules={[{ required: true, message: "Choose a subject" }]}
        >
          <FormSelect
            options={subjectOptions}
            placeholder={
              subjectsQuery.isFetching || myAssignmentsQuery.isFetching
                ? "Loading subjects…"
                : "Choose a subject"
            }
            disabled={lockStructure}
            onChange={() => {
              if (!canManageAll) form.setFieldValue("sectionIds", []);
            }}
          />
        </Form.Item>
      </div>
      <Form.Item
        name="sectionIds"
        label="Classes"
        rules={[{ required: true, message: "Pick at least one class" }]}
        extra={canManageAll ? undefined : "Only classes where you teach this subject are listed."}
      >
        <FormMultiSelect
          options={sectionOptions}
          placeholder="Choose one or more classes"
          disabled={lockStructure}
        />
      </Form.Item>
      <div className="ox-form-row">
        <Form.Item
          name="opensAt"
          label="Opens"
          rules={[{ required: true, message: "Choose when it opens" }]}
        >
          <FormDateTime disabled={lockOpening} />
        </Form.Item>
        <Form.Item
          name="closesAt"
          label="Closes"
          dependencies={["opensAt"]}
          rules={[
            { required: true, message: "Choose when it closes" },
            {
              // Both are "2026-12-07T09:30", so comparing the text compares the times.
              validator: (_, value?: string) => {
                const opensAt = form.getFieldValue("opensAt") as string | undefined;
                return value && opensAt && value <= opensAt
                  ? Promise.reject(new Error("Must be after the opening time"))
                  : Promise.resolve();
              },
            },
          ]}
        >
          <FormDateTime disabled={lockClosing} />
        </Form.Item>
      </div>
      <p className="ox-form-note">
        Students can start any time between these. Late starters get less time if the exam closes first.
      </p>
      <div className="ox-form-row" data-columns="3">
        <Form.Item
          name="durationMinutes"
          label="Time limit (minutes)"
          rules={[{ required: true, message: "Enter the minutes" }]}
        >
          <FormNumberInput min={1} max={600} disabled={lockStructure} />
        </Form.Item>
        <Form.Item
          name="maxAttempts"
          label="Attempts allowed"
          rules={[{ required: true, message: "Enter a number" }]}
        >
          <FormNumberInput min={1} max={10} disabled={lockStructure} />
        </Form.Item>
        <Form.Item name="resultsVisibility" label="Show results">
          <FormSelect
            options={Object.entries(RESULTS_VISIBILITY_LABELS).map(([value, label]) => ({
              value,
              label,
            }))}
          />
        </Form.Item>
      </div>
      <div className="ox-form-switches">
        <Form.Item name="shuffleQuestions" valuePropName="checked" noStyle>
          <FormSwitch disabled={lockStructure}>Shuffle question order</FormSwitch>
        </Form.Item>
        <Form.Item name="shuffleOptions" valuePropName="checked" noStyle>
          <FormSwitch disabled={lockStructure}>Shuffle answer options</FormSwitch>
        </Form.Item>
      </div>
      <Form.Item name="instructions" label="Instructions for students (optional)">
        <FormTextarea rows={4} maxLength={5000} placeholder="What to bring, what is allowed, how it is marked" />
      </Form.Item>
    </>
  );
}
