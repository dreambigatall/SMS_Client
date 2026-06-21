import type {
  HomeroomAssignment,
  TeacherAssignment,
} from "@/store/serverstate/server/academics/types";

export function resolveSectionClassLevelId(
  sectionId: string,
  section?: { classLevelId?: string; classLevel?: { id?: string } | null },
  lookup?: (id: string) => { classLevelId?: string } | undefined,
) {
  return (
    section?.classLevelId ??
    section?.classLevel?.id ??
    lookup?.(sectionId)?.classLevelId
  );
}

export function teacherAssignmentFormValues(
  assignment: TeacherAssignment,
  lookupSection?: (id: string) => { classLevelId?: string } | undefined,
) {
  const sectionId = assignment.sectionId ?? assignment.section?.id ?? "";
  return {
    teacherId: assignment.teacherId ?? assignment.teacher?.id,
    subjectId: assignment.subjectId ?? assignment.subject?.id,
    classLevelId: resolveSectionClassLevelId(
      sectionId,
      assignment.section,
      lookupSection,
    ),
    sectionId,
    academicYearId: assignment.academicYearId ?? assignment.academicYear?.id,
    academicTermId:
      assignment.academicTermId ?? assignment.academicTerm?.id ?? undefined,
    role: assignment.role ?? "PRIMARY",
  };
}

export function homeroomAssignmentFormValues(
  assignment: HomeroomAssignment,
  lookupSection?: (id: string) => { classLevelId?: string } | undefined,
) {
  const sectionId = assignment.sectionId ?? assignment.section?.id ?? "";
  return {
    teacherId: assignment.teacherId ?? assignment.teacher?.id,
    classLevelId: resolveSectionClassLevelId(
      sectionId,
      assignment.section,
      lookupSection,
    ),
    sectionId,
    academicYearId: assignment.academicYearId ?? assignment.academicYear?.id,
    academicTermId:
      assignment.academicTermId ?? assignment.academicTerm?.id ?? undefined,
  };
}
