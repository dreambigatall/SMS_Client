"use client";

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
import {
  DatePicker,
  Form,
  Input,
  InputNumber,
  Select,
  Switch,
  type FormInstance,
} from "antd";
import type dayjs from "dayjs";
import { useMemo } from "react";

export type OnlineExamFormValues = {
  title: string;
  subjectId: string;
  academicYearId: string;
  sectionIds: string[];
  window: [dayjs.Dayjs, dayjs.Dayjs];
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
  lockSchedule,
}: {
  form: FormInstance<OnlineExamFormValues>;
  /** Subject, year, sections, duration, attempts, shuffle. */
  lockStructure?: boolean;
  /** Opening time (closing time stays editable while published). */
  lockSchedule?: boolean;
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
        rules={[{ required: true, max: 160 }]}
      >
        <Input placeholder="e.g. Grade 9 Algebra — Unit 3 quiz" />
      </Form.Item>
      <div className="grid grid-cols-1 gap-x-3 md:grid-cols-2">
        <Form.Item
          name="academicYearId"
          label="Academic year"
          rules={[{ required: true }]}
        >
          <Select
            options={yearOptions}
            loading={yearsQuery.isFetching}
            disabled={lockStructure}
            onChange={() => form.setFieldValue("sectionIds", [])}
          />
        </Form.Item>
        <Form.Item
          name="subjectId"
          label="Subject"
          rules={[{ required: true }]}
        >
          <Select
            options={subjectOptions}
            showSearch
            optionFilterProp="label"
            disabled={lockStructure}
            loading={subjectsQuery.isFetching || myAssignmentsQuery.isFetching}
            onChange={() => {
              if (!canManageAll) form.setFieldValue("sectionIds", []);
            }}
          />
        </Form.Item>
      </div>
      <Form.Item
        name="sectionIds"
        label="Classes (sections)"
        rules={[{ required: true, message: "Pick at least one section" }]}
        extra={
          canManageAll
            ? undefined
            : "Only sections where you teach this subject are listed."
        }
      >
        <Select
          mode="multiple"
          options={sectionOptions}
          optionFilterProp="label"
          disabled={lockStructure}
        />
      </Form.Item>
      <Form.Item
        name="window"
        label="Available from / until"
        rules={[{ required: true }]}
        extra="Students can start any time in this window. Late starters get less time if the window closes first."
      >
        <DatePicker.RangePicker
          showTime={{ format: "HH:mm" }}
          format="YYYY-MM-DD HH:mm"
          className="w-full"
          disabled={lockSchedule ? [true, false] : undefined}
        />
      </Form.Item>
      <div className="grid grid-cols-1 gap-x-3 md:grid-cols-3">
        <Form.Item
          name="durationMinutes"
          label="Time limit (minutes)"
          rules={[{ required: true }]}
        >
          <InputNumber
            min={1}
            max={600}
            className="!w-full"
            disabled={lockStructure}
          />
        </Form.Item>
        <Form.Item
          name="maxAttempts"
          label="Attempts allowed"
          rules={[{ required: true }]}
        >
          <InputNumber
            min={1}
            max={10}
            className="!w-full"
            disabled={lockStructure}
          />
        </Form.Item>
        <Form.Item name="resultsVisibility" label="Show results">
          <Select
            options={Object.entries(RESULTS_VISIBILITY_LABELS).map(
              ([value, label]) => ({ value, label }),
            )}
          />
        </Form.Item>
      </div>
      <div className="flex flex-wrap gap-6">
        <Form.Item
          name="shuffleQuestions"
          label="Shuffle question order"
          valuePropName="checked"
        >
          <Switch disabled={lockStructure} />
        </Form.Item>
        <Form.Item
          name="shuffleOptions"
          label="Shuffle answer options"
          valuePropName="checked"
        >
          <Switch disabled={lockStructure} />
        </Form.Item>
      </div>
      <Form.Item name="instructions" label="Instructions for students">
        <Input.TextArea rows={3} maxLength={5000} showCount />
      </Form.Item>
    </>
  );
}
