import { queryOptions } from "@tanstack/react-query";
import type { OnboardingChecklist } from "@/lib/onboarding";
import { api } from "../lib/api-client";
import { getListData, type ListResponse } from "../lib/types";
import type {
  AcademicTerm,
  AcademicYear,
  AcademicStream,
  ClassLevel,
  HomeroomAssignment,
  AttendanceSectionOption,
  AttendanceAuditLog,
  Assessment,
  AssessmentScoreGrid,
  ExamAssignment,
  ExamMissingScoresReport,
  ExamPeriod,
  ExamScoreGrid,
  GradingScale,
  GradebookAssignment,
  EnrollmentCandidateStudent,
  PublishedReportCard,
  ReportCardPreview,
  ResultFormula,
  Section,
  SectionAttendanceReport,
  SectionEnrollment,
  StudentAttendanceSheet,
  Subject,
  TeacherAssignment,
  TeachingDashboard,
} from "./types";

export const academicsKeys = {
  all: ["academics"] as const,
  onboardingChecklist: () =>
    [...academicsKeys.all, "onboarding-checklist"] as const,
  years: () => [...academicsKeys.all, "years"] as const,
  terms: (academicYearId?: string) =>
    [...academicsKeys.all, "terms", academicYearId ?? "all"] as const,
  classLevels: () => [...academicsKeys.all, "class-levels"] as const,
  streams: (classLevelId?: string) =>
    [...academicsKeys.all, "academic-streams", classLevelId ?? "all"] as const,
  sections: (classLevelId?: string) =>
    [...academicsKeys.all, "sections", classLevelId ?? "all"] as const,
  subjects: () => [...academicsKeys.all, "subjects"] as const,
  teacherAssignments: () =>
    [...academicsKeys.all, "teacher-assignments"] as const,
  homeroomAssignments: () =>
    [...academicsKeys.all, "homeroom-assignments"] as const,
  attendanceSections: () =>
    [...academicsKeys.all, "attendance", "sections"] as const,
  attendanceSheet: (params?: {
    sectionId?: string;
    academicYearId?: string;
    academicTermId?: string | null;
    attendanceDate?: string;
  }) => [...academicsKeys.all, "attendance", "sheet", params] as const,
  attendanceSectionReport: (params?: {
    sectionId?: string;
    academicYearId?: string;
    academicTermId?: string | null;
    dateFrom?: string;
    dateTo?: string;
  }) =>
    [...academicsKeys.all, "attendance", "report", "section", params] as const,
  attendanceAudit: (sessionId?: string) =>
    [...academicsKeys.all, "attendance", "audit", sessionId ?? "none"] as const,
  gradebookAssignments: (academicYearId?: string) =>
    [
      ...academicsKeys.all,
      "gradebook",
      "assignments",
      academicYearId ?? "all",
    ] as const,
  assessments: (params?: {
    sectionId?: string;
    subjectId?: string;
    academicYearId?: string;
    academicTermId?: string | null;
  }) => [...academicsKeys.all, "gradebook", "assessments", params] as const,
  assessmentGrid: (assessmentId?: string) =>
    [
      ...academicsKeys.all,
      "gradebook",
      "assessment-grid",
      assessmentId ?? "none",
    ] as const,
  examPeriods: (academicYearId?: string) =>
    [
      ...academicsKeys.all,
      "exams",
      "periods",
      academicYearId ?? "all",
    ] as const,
  examAssignments: (params?: {
    examPeriodId?: string;
    academicYearId?: string;
  }) => [...academicsKeys.all, "exams", "assignments", params] as const,
  examScoreGrid: (
    examPeriodId?: string,
    params?: {
      sectionId?: string;
      subjectId?: string;
      academicYearId?: string;
      academicTermId?: string | null;
    },
  ) =>
    [
      ...academicsKeys.all,
      "exams",
      "score-grid",
      examPeriodId ?? "none",
      params,
    ] as const,
  examMissingScores: (
    examPeriodId?: string,
    params?: { sectionId?: string; subjectId?: string },
  ) =>
    [
      ...academicsKeys.all,
      "exams",
      "missing-scores",
      examPeriodId ?? "none",
      params,
    ] as const,
  teachingDashboard: (params?: { date?: string; academicYearId?: string }) =>
    [...academicsKeys.all, "teaching", "dashboard", params] as const,
  gradingScales: () =>
    [...academicsKeys.all, "result-rules", "grading-scales"] as const,
  resultFormulas: (params?: {
    academicYearId?: string;
    academicTermId?: string | null;
    classLevelId?: string | null;
    subjectId?: string | null;
  }) => [...academicsKeys.all, "result-rules", "formulas", params] as const,
  reportCardPreview: (params?: {
    studentId?: string;
    academicYearId?: string;
    academicTermId?: string | null;
  }) => [...academicsKeys.all, "report-cards", "preview", params] as const,
  publishedReportCard: (params?: {
    studentId?: string;
    academicYearId?: string;
    academicTermId?: string | null;
  }) => [...academicsKeys.all, "report-cards", "published", params] as const,
  enrollments: (sectionId?: string, academicYearId?: string) =>
    [
      ...academicsKeys.all,
      "section-enrollments",
      sectionId ?? "all-sections",
      academicYearId ?? "all-years",
    ] as const,
  unassignedStudents: (params?: {
    academicYearId?: string;
    classLevelId?: string;
    streamId?: string;
  }) => [...academicsKeys.all, "section-enrollments", "unassigned", params] as const,
};

export const onboardingChecklistQueryOptions = () =>
  queryOptions({
    queryKey: academicsKeys.onboardingChecklist(),
    queryFn: async () => {
      const { data } = await api.get<OnboardingChecklist>(
        "/academics/onboarding/checklist",
      );
      return data;
    },
  });

export const academicYearsQueryOptions = () =>
  queryOptions({
    queryKey: academicsKeys.years(),
    queryFn: async () => {
      const { data } = await api.get<AcademicYear[]>("/academic-years");
      return data;
    },
  });

export const academicTermsQueryOptions = (academicYearId?: string) =>
  queryOptions({
    queryKey: academicsKeys.terms(academicYearId),
    queryFn: async () => {
      const { data } = await api.get<AcademicTerm[]>("/academic-terms", {
        params: academicYearId ? { academicYearId } : undefined,
      });
      return data;
    },
  });

export const classLevelsQueryOptions = () =>
  queryOptions({
    queryKey: academicsKeys.classLevels(),
    queryFn: async () => {
      const { data } = await api.get<ClassLevel[]>("/class-levels");
      return data;
    },
  });

export const academicStreamsQueryOptions = (classLevelId?: string) =>
  queryOptions({
    queryKey: academicsKeys.streams(classLevelId),
    queryFn: async () => {
      const { data } = await api.get<AcademicStream[]>("/academic-streams", {
        params: classLevelId ? { classLevelId } : undefined,
      });
      return data;
    },
  });

export const sectionsQueryOptions = (classLevelId?: string) =>
  queryOptions({
    queryKey: academicsKeys.sections(classLevelId),
    queryFn: async () => {
      const { data } = await api.get<ListResponse<Section>>("/sections", {
        params: {
          page: 1,
          limit: 100,
          ...(classLevelId ? { classLevelId } : {}),
        },
      });
      return getListData<Section>(data);
    },
  });

export const subjectsQueryOptions = () =>
  queryOptions({
    queryKey: academicsKeys.subjects(),
    queryFn: async () => {
      const { data } = await api.get<ListResponse<Subject>>("/subjects", {
        params: { page: 1, limit: 100 },
      });
      return getListData<Subject>(data);
    },
  });

export const teacherAssignmentsQueryOptions = () =>
  queryOptions({
    queryKey: academicsKeys.teacherAssignments(),
    queryFn: async () => {
      const { data } = await api.get<ListResponse<TeacherAssignment>>(
        "/teacher-assignments",
        { params: { page: 1, limit: 100 } },
      );
      return getListData<TeacherAssignment>(data);
    },
  });

export const teacherAssignmentsMeQueryOptions = () =>
  queryOptions({
    queryKey: [...academicsKeys.teacherAssignments(), "me"] as const,
    queryFn: async () => {
      const { data } = await api.get<TeacherAssignment[]>(
        "/teacher-assignments/me",
      );
      return data;
    },
  });

export const homeroomAssignmentsQueryOptions = () =>
  queryOptions({
    queryKey: academicsKeys.homeroomAssignments(),
    queryFn: async () => {
      const { data } = await api.get<ListResponse<HomeroomAssignment>>(
        "/homeroom-assignments",
        { params: { page: 1, limit: 100 } },
      );
      return getListData<HomeroomAssignment>(data);
    },
  });

export const homeroomAssignmentsMeQueryOptions = () =>
  queryOptions({
    queryKey: [...academicsKeys.homeroomAssignments(), "me"] as const,
    queryFn: async () => {
      const { data } = await api.get<HomeroomAssignment[]>(
        "/homeroom-assignments/me",
      );
      return data;
    },
  });

export const sectionEnrollmentsQueryOptions = (
  sectionId?: string,
  academicYearId?: string,
) =>
  queryOptions({
    queryKey: academicsKeys.enrollments(sectionId, academicYearId),
    queryFn: async () => {
      const { data } = await api.get<SectionEnrollment[]>(
        "/section-enrollments",
        {
          params:
            sectionId && academicYearId
              ? { sectionId, academicYearId }
              : undefined,
        },
      );
      return data;
    },
    enabled: Boolean(sectionId && academicYearId),
  });

export const unassignedEnrollmentStudentsQueryOptions = (params?: {
  academicYearId?: string;
  classLevelId?: string;
  streamId?: string;
}) =>
  queryOptions({
    queryKey: academicsKeys.unassignedStudents(params),
    queryFn: async () => {
      const { data } = await api.get<EnrollmentCandidateStudent[]>(
        "/section-enrollments/unassigned-students",
        { params },
      );
      return data;
    },
    enabled: Boolean(params?.academicYearId && params.classLevelId),
  });

export const myAttendanceSectionsQueryOptions = (academicYearId?: string) =>
  queryOptions({
    queryKey: [
      ...academicsKeys.attendanceSections(),
      academicYearId ?? "all",
    ] as const,
    queryFn: async () => {
      const { data } = await api.get<AttendanceSectionOption[]>(
        "/attendance/student/my-sections",
        { params: academicYearId ? { academicYearId } : undefined },
      );
      return data;
    },
  });

export const studentAttendanceSheetQueryOptions = (params?: {
  sectionId?: string;
  academicYearId?: string;
  academicTermId?: string | null;
  attendanceDate?: string;
}) =>
  queryOptions({
    queryKey: academicsKeys.attendanceSheet(params),
    queryFn: async () => {
      const { data } = await api.get<StudentAttendanceSheet>(
        "/attendance/student/sheet",
        { params },
      );
      return data;
    },
    enabled: Boolean(
      params?.sectionId && params.academicYearId && params.attendanceDate,
    ),
  });

export const sectionAttendanceReportQueryOptions = (params?: {
  sectionId?: string;
  academicYearId?: string;
  academicTermId?: string | null;
  dateFrom?: string;
  dateTo?: string;
}) =>
  queryOptions({
    queryKey: academicsKeys.attendanceSectionReport(params),
    queryFn: async () => {
      const { data } = await api.get<SectionAttendanceReport>(
        "/attendance/student/reports/section",
        { params },
      );
      return data;
    },
    enabled: Boolean(
      params?.sectionId &&
      params.academicYearId &&
      params.dateFrom &&
      params.dateTo,
    ),
  });

export const attendanceAuditQueryOptions = (sessionId?: string) =>
  queryOptions({
    queryKey: academicsKeys.attendanceAudit(sessionId),
    queryFn: async () => {
      const { data } = await api.get<AttendanceAuditLog[]>(
        "/attendance/student/audit",
        { params: { sessionId } },
      );
      return data;
    },
    enabled: Boolean(sessionId),
  });

export const gradebookAssignmentsQueryOptions = (academicYearId?: string) =>
  queryOptions({
    queryKey: academicsKeys.gradebookAssignments(academicYearId),
    queryFn: async () => {
      const { data } = await api.get<GradebookAssignment[]>(
        "/gradebook/my-assignments",
        { params: academicYearId ? { academicYearId } : undefined },
      );
      return data;
    },
  });

export const assessmentsQueryOptions = (params?: {
  sectionId?: string;
  subjectId?: string;
  academicYearId?: string;
  academicTermId?: string | null;
}) =>
  queryOptions({
    queryKey: academicsKeys.assessments(params),
    queryFn: async () => {
      const { data } = await api.get<Assessment[]>("/gradebook/assessments", {
        params,
      });
      return data;
    },
    enabled: Boolean(
      params?.sectionId && params.subjectId && params.academicYearId,
    ),
  });

export const assessmentGridQueryOptions = (assessmentId?: string) =>
  queryOptions({
    queryKey: academicsKeys.assessmentGrid(assessmentId),
    queryFn: async () => {
      const { data } = await api.get<AssessmentScoreGrid>(
        `/gradebook/assessments/${assessmentId}/grid`,
      );
      return data;
    },
    enabled: Boolean(assessmentId),
  });

export const examPeriodsQueryOptions = (academicYearId?: string) =>
  queryOptions({
    queryKey: academicsKeys.examPeriods(academicYearId),
    queryFn: async () => {
      const { data } = await api.get<ExamPeriod[]>("/exams/periods", {
        params: academicYearId ? { academicYearId } : undefined,
      });
      return data;
    },
  });

export const examAssignmentsQueryOptions = (params?: {
  examPeriodId?: string;
  academicYearId?: string;
}) =>
  queryOptions({
    queryKey: academicsKeys.examAssignments(params),
    queryFn: async () => {
      const { data } = await api.get<ExamAssignment[]>(
        "/exams/my-assignments",
        { params },
      );
      return data;
    },
    enabled: Boolean(params?.examPeriodId || params?.academicYearId),
  });

export const examScoreGridQueryOptions = (
  examPeriodId?: string,
  params?: {
    sectionId?: string;
    subjectId?: string;
    academicYearId?: string;
    academicTermId?: string | null;
  },
) =>
  queryOptions({
    queryKey: academicsKeys.examScoreGrid(examPeriodId, params),
    queryFn: async () => {
      const { data } = await api.get<ExamScoreGrid>(
        `/exams/periods/${examPeriodId}/grid`,
        { params },
      );
      return data;
    },
    enabled: Boolean(
      examPeriodId &&
      params?.sectionId &&
      params.subjectId &&
      params.academicYearId,
    ),
  });

export const examMissingScoresQueryOptions = (
  examPeriodId?: string,
  params?: { sectionId?: string; subjectId?: string },
) =>
  queryOptions({
    queryKey: academicsKeys.examMissingScores(examPeriodId, params),
    queryFn: async () => {
      const { data } = await api.get<ExamMissingScoresReport>(
        `/exams/periods/${examPeriodId}/missing-scores`,
        { params },
      );
      return data;
    },
    enabled: Boolean(examPeriodId),
  });

export const teachingDashboardQueryOptions = (params?: {
  date?: string;
  academicYearId?: string;
}) =>
  queryOptions({
    queryKey: academicsKeys.teachingDashboard(params),
    queryFn: async () => {
      const { data } = await api.get<TeachingDashboard>("/teaching/dashboard", {
        params,
      });
      return data;
    },
  });

export const gradingScalesQueryOptions = () =>
  queryOptions({
    queryKey: academicsKeys.gradingScales(),
    queryFn: async () => {
      const { data } = await api.get<GradingScale[]>(
        "/academic-result-rules/grading-scales",
      );
      return data;
    },
  });

export const resultFormulasQueryOptions = (params?: {
  academicYearId?: string;
  academicTermId?: string | null;
  classLevelId?: string | null;
  subjectId?: string | null;
}) =>
  queryOptions({
    queryKey: academicsKeys.resultFormulas(params),
    queryFn: async () => {
      const { data } = await api.get<ResultFormula[]>(
        "/academic-result-rules/formulas",
        { params },
      );
      return data;
    },
  });

export const reportCardPreviewQueryOptions = (params?: {
  studentId?: string;
  academicYearId?: string;
  academicTermId?: string | null;
}) =>
  queryOptions({
    queryKey: academicsKeys.reportCardPreview(params),
    queryFn: async () => {
      const { data } = await api.get<ReportCardPreview>(
        "/report-cards/preview",
        { params },
      );
      return data;
    },
    enabled: Boolean(params?.studentId && params.academicYearId),
  });

export const publishedReportCardQueryOptions = (params?: {
  studentId?: string;
  academicYearId?: string;
  academicTermId?: string | null;
}) =>
  queryOptions({
    queryKey: academicsKeys.publishedReportCard(params),
    queryFn: async () => {
      const { data } = await api.get<PublishedReportCard>(
        "/report-cards/published",
        { params },
      );
      return data;
    },
    enabled: Boolean(params?.studentId && params.academicYearId),
    retry: false,
  });
