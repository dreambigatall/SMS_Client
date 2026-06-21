"use client";

import { DirectoryTable } from "@/components/dashboard/styled-directory-table";
import {
  homeroomAssignmentsMeQueryOptions,
  teacherAssignmentsMeQueryOptions,
} from "@/store/serverstate/server/academics/queries";
import type {
  HomeroomAssignment,
  TeacherAssignment,
} from "@/store/serverstate/server/academics/types";
import { useQuery } from "@tanstack/react-query";
import type { ColumnsType } from "antd/es/table";
import { useMemo } from "react";
import {
  AcademicsContextBar,
  AcademicsListCard,
  AcademicsPageHeader,
  AcademicsPageShell,
  AcademicsPagination,
  AcademicsTableWrap,
  useTablePage,
} from "./academics-list-ui";
import { ACADEMICS_PAGE_SIZE, paginateSlice } from "./academics-utils";
import { useAcademicsContextBar } from "./use-academics-context-bar";

const subjectClassColumns: ColumnsType<TeacherAssignment> = [
  {
    title: "Subject",
    key: "subject",
    render: (_, row) => row.subject?.name ?? row.subjectId,
  },
  {
    title: "Section",
    key: "section",
    render: (_, row) => row.section?.name ?? row.sectionId,
  },
  {
    title: "Term",
    key: "term",
    render: (_, row) => row.academicTerm?.name ?? "Whole year",
  },
];

const homeroomColumns: ColumnsType<HomeroomAssignment> = [
  {
    title: "Section",
    key: "section",
    render: (_, row) => row.section?.name ?? row.sectionId,
  },
  {
    title: "Term",
    key: "term",
    render: (_, row) => row.academicTerm?.name ?? "Whole year",
  },
];

type AcademicsSection = "teacher-view";

export function AcademicsWorkspace({ section }: { section: AcademicsSection }) {
  const ctx = useAcademicsContextBar();
  const [subjectPage, setSubjectPage] = useTablePage();
  const [homeroomPage, setHomeroomPage] = useTablePage();

  const teacherAssignmentsMeQuery = useQuery(
    teacherAssignmentsMeQueryOptions(),
  );
  const homeroomAssignmentsMeQuery = useQuery(
    homeroomAssignmentsMeQueryOptions(),
  );

  const subjectRows = useMemo(
    () => teacherAssignmentsMeQuery.data ?? [],
    [teacherAssignmentsMeQuery.data],
  );
  const homeroomRows = useMemo(
    () => homeroomAssignmentsMeQuery.data ?? [],
    [homeroomAssignmentsMeQuery.data],
  );

  const { slice: subjectSlice } = paginateSlice(
    subjectRows,
    subjectPage,
    ACADEMICS_PAGE_SIZE,
  );
  const { slice: homeroomSlice } = paginateSlice(
    homeroomRows,
    homeroomPage,
    ACADEMICS_PAGE_SIZE,
  );

  if (section !== "teacher-view") {
    return null;
  }

  return (
    <AcademicsPageShell>
      <AcademicsPageHeader />
      <AcademicsContextBar
        yearOptions={ctx.yearOptions}
        termOptions={ctx.termOptions}
        effectiveYearId={ctx.effectiveYearId}
        selectedTermId={ctx.selectedTermId}
        onYearChange={(value) => {
          ctx.setSelectedYearId(value);
          ctx.setSelectedTermId(undefined);
        }}
        onTermChange={ctx.setSelectedTermId}
        classLevels={ctx.levels.length}
        sections={ctx.allSections.length}
        subjects={ctx.subjects.length}
      />

      <div className="academics-page__split">
        <AcademicsListCard
          title="My subject classes"
          footer={
            <AcademicsPagination
              total={subjectRows.length}
              page={subjectPage}
              onPageChange={setSubjectPage}
            />
          }
        >
          <AcademicsTableWrap>
            <DirectoryTable<TeacherAssignment>
              variant="academics"
              rowKey="id"
              columns={subjectClassColumns}
              dataSource={subjectSlice}
              loading={
                teacherAssignmentsMeQuery.isFetching && subjectRows.length === 0
              }
              locale={{
                emptyText:
                  "No subject class assignments for your account yet.",
              }}
            />
          </AcademicsTableWrap>
        </AcademicsListCard>

        <AcademicsListCard
          title="My homeroom sections"
          footer={
            <AcademicsPagination
              total={homeroomRows.length}
              page={homeroomPage}
              onPageChange={setHomeroomPage}
            />
          }
        >
          <AcademicsTableWrap>
            <DirectoryTable<HomeroomAssignment>
              variant="academics"
              rowKey="id"
              columns={homeroomColumns}
              dataSource={homeroomSlice}
              loading={
                homeroomAssignmentsMeQuery.isFetching && homeroomRows.length === 0
              }
              locale={{
                emptyText:
                  "No homeroom sections assigned to your account yet.",
              }}
            />
          </AcademicsTableWrap>
        </AcademicsListCard>
      </div>
    </AcademicsPageShell>
  );
}
