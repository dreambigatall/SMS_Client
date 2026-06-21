import { useMutation, useQueryClient } from "@tanstack/react-query";
import { api } from "../lib/api-client";
import { academicsKeys } from "./queries";
import type {
  Assessment,
  AssessmentScoreGrid,
  AssessmentType,
  BulkEnrollmentResponse,
  BulkPublishReportCardsResponse,
  ExamPeriod,
  ExamPeriodStatus,
  ExamScoreGrid,
  GradingScale,
  PublishedReportCard,
  ResultComponentType,
  ResultFormula,
  StudentAttendanceStatus,
} from "./types";

export function useCreateAcademicYear() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async (body: {
      name: string;
      startDate: string;
      endDate: string;
      isCurrent?: boolean;
    }) => {
      const { data } = await api.post("/academic-years", body);
      return data;
    },
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: academicsKeys.all });
      qc.invalidateQueries({ queryKey: academicsKeys.onboardingChecklist() });
    },
  });
}

export function useCreateAcademicTerm() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async (body: {
      academicYearId: string;
      name: string;
      type: string;
      code?: string;
      sortOrder: number;
      startDate: string;
      endDate: string;
      isCurrent?: boolean;
    }) => {
      const { data } = await api.post("/academic-terms", body);
      return data;
    },
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: academicsKeys.all });
      qc.invalidateQueries({ queryKey: academicsKeys.onboardingChecklist() });
    },
  });
}

export function useUpdateAcademicYear() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async (body: {
      id: string;
      name?: string;
      startDate?: string;
      endDate?: string;
      isCurrent?: boolean;
    }) => {
      const { id, ...payload } = body;
      const { data } = await api.patch(`/academic-years/${id}`, payload);
      return data;
    },
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: academicsKeys.all });
      qc.invalidateQueries({ queryKey: academicsKeys.onboardingChecklist() });
    },
  });
}

export function useDeleteAcademicYear() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async (id: string) => {
      const { data } = await api.delete<{ deleted: boolean }>(
        `/academic-years/${id}`,
      );
      return data;
    },
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: academicsKeys.all });
      qc.invalidateQueries({ queryKey: academicsKeys.onboardingChecklist() });
    },
  });
}

export function useUpdateAcademicTerm() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async (body: {
      id: string;
      academicYearId?: string;
      name?: string;
      type?: string;
      code?: string;
      sortOrder?: number;
      startDate?: string;
      endDate?: string;
      isCurrent?: boolean;
    }) => {
      const { id, ...payload } = body;
      const { data } = await api.patch(`/academic-terms/${id}`, payload);
      return data;
    },
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: academicsKeys.all });
      qc.invalidateQueries({ queryKey: academicsKeys.onboardingChecklist() });
    },
  });
}

export function useDeleteAcademicTerm() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async (id: string) => {
      const { data } = await api.delete<{ deleted: boolean }>(
        `/academic-terms/${id}`,
      );
      return data;
    },
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: academicsKeys.all });
      qc.invalidateQueries({ queryKey: academicsKeys.onboardingChecklist() });
    },
  });
}

export function useCreateClassLevel() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async (body: { name: string }) => {
      const { data } = await api.post("/class-levels", body);
      return data;
    },
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: academicsKeys.all });
      qc.invalidateQueries({ queryKey: academicsKeys.onboardingChecklist() });
    },
  });
}

export function useCreateAcademicStream() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async (body: {
      classLevelId: string;
      name: string;
      code?: string;
      description?: string;
    }) => {
      const { data } = await api.post("/academic-streams", body);
      return data;
    },
    onSuccess: () => qc.invalidateQueries({ queryKey: academicsKeys.all }),
  });
}

export function useCreateSection() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async (body: {
      name: string;
      roomNumber?: string;
      classLevelId: string;
      streamId?: string;
    }) => {
      const { data } = await api.post("/sections", body);
      return data;
    },
    onSuccess: () => qc.invalidateQueries({ queryKey: academicsKeys.all }),
  });
}

export function useUpdateClassLevel() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async (body: { id: string; name?: string }) => {
      const { id, ...payload } = body;
      const { data } = await api.patch(`/class-levels/${id}`, payload);
      return data;
    },
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: academicsKeys.all });
      qc.invalidateQueries({ queryKey: academicsKeys.onboardingChecklist() });
    },
  });
}

export function useDeleteClassLevel() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async (id: string) => {
      const { data } = await api.delete<{ deleted: boolean }>(
        `/class-levels/${id}`,
      );
      return data;
    },
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: academicsKeys.all });
      qc.invalidateQueries({ queryKey: academicsKeys.onboardingChecklist() });
    },
  });
}

export function useUpdateAcademicStream() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async (body: {
      id: string;
      classLevelId?: string;
      name?: string;
      code?: string;
      description?: string;
    }) => {
      const { id, ...payload } = body;
      const { data } = await api.patch(`/academic-streams/${id}`, payload);
      return data;
    },
    onSuccess: () => qc.invalidateQueries({ queryKey: academicsKeys.all }),
  });
}

export function useDeleteAcademicStream() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async (id: string) => {
      const { data } = await api.delete<{ deleted: boolean }>(
        `/academic-streams/${id}`,
      );
      return data;
    },
    onSuccess: () => qc.invalidateQueries({ queryKey: academicsKeys.all }),
  });
}

export function useUpdateSection() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async (body: {
      id: string;
      name?: string;
      roomNumber?: string;
      classLevelId?: string;
      streamId?: string | null;
    }) => {
      const { id, ...payload } = body;
      const { data } = await api.patch(`/sections/${id}`, payload);
      return data;
    },
    onSuccess: () => qc.invalidateQueries({ queryKey: academicsKeys.all }),
  });
}

export function useDeleteSection() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async (id: string) => {
      const { data } = await api.delete<{ deleted: boolean }>(
        `/sections/${id}`,
      );
      return data;
    },
    onSuccess: () => qc.invalidateQueries({ queryKey: academicsKeys.all }),
  });
}

export function useCreateSubject() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async (body: { name: string; code: string }) => {
      const { data } = await api.post("/subjects", body);
      return data;
    },
    onSuccess: () => qc.invalidateQueries({ queryKey: academicsKeys.all }),
  });
}

export function useUpdateSubject() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async (body: { id: string; name?: string; code?: string }) => {
      const { id, ...payload } = body;
      const { data } = await api.patch(`/subjects/${id}`, payload);
      return data;
    },
    onSuccess: () => qc.invalidateQueries({ queryKey: academicsKeys.all }),
  });
}

export function useDeleteSubject() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async (id: string) => {
      const { data } = await api.delete<{ deleted: boolean }>(
        `/subjects/${id}`,
      );
      return data;
    },
    onSuccess: () => qc.invalidateQueries({ queryKey: academicsKeys.all }),
  });
}

export function useCreateTeacherAssignment() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async (body: {
      teacherId: string;
      subjectId: string;
      sectionId: string;
      academicYearId: string;
      academicTermId?: string;
      role?: string;
    }) => {
      const { data } = await api.post("/teacher-assignments", body);
      return data;
    },
    onSuccess: () => qc.invalidateQueries({ queryKey: academicsKeys.all }),
  });
}

export function useDeleteTeacherAssignment() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async (id: string) => {
      const { data } = await api.delete<{ deleted: boolean }>(
        `/teacher-assignments/${id}`,
      );
      return data;
    },
    onSuccess: () => qc.invalidateQueries({ queryKey: academicsKeys.all }),
  });
}

export function useUpdateTeacherAssignment() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async (body: {
      id: string;
      teacherId?: string;
      subjectId?: string;
      sectionId?: string;
      academicYearId?: string;
      academicTermId?: string | null;
      role?: string;
    }) => {
      const { id, ...payload } = body;
      const { data } = await api.patch(`/teacher-assignments/${id}`, payload);
      return data;
    },
    onSuccess: () => qc.invalidateQueries({ queryKey: academicsKeys.all }),
  });
}

export function useCreateHomeroomAssignment() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async (body: {
      teacherId: string;
      sectionId: string;
      academicYearId: string;
      academicTermId?: string;
    }) => {
      const { data } = await api.post("/homeroom-assignments", body);
      return data;
    },
    onSuccess: () => qc.invalidateQueries({ queryKey: academicsKeys.all }),
  });
}

export function useDeleteHomeroomAssignment() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async (id: string) => {
      const { data } = await api.delete<{ deleted: boolean }>(
        `/homeroom-assignments/${id}`,
      );
      return data;
    },
    onSuccess: () => qc.invalidateQueries({ queryKey: academicsKeys.all }),
  });
}

export function useUpdateHomeroomAssignment() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async (body: {
      id: string;
      teacherId?: string;
      sectionId?: string;
      academicYearId?: string;
      academicTermId?: string | null;
    }) => {
      const { id, ...payload } = body;
      const { data } = await api.patch(`/homeroom-assignments/${id}`, payload);
      return data;
    },
    onSuccess: () => qc.invalidateQueries({ queryKey: academicsKeys.all }),
  });
}

export function useBulkSectionEnrollment() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async (body: {
      sectionId: string;
      academicYearId: string;
      studentIds: string[];
    }) => {
      const { data } = await api.post<BulkEnrollmentResponse>(
        "/section-enrollments/bulk",
        body,
      );
      return data;
    },
    onSuccess: () => qc.invalidateQueries({ queryKey: academicsKeys.all }),
  });
}

export function useDeleteSectionEnrollment() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async (id: string) => {
      const { data } = await api.delete<{ deleted: boolean }>(
        `/section-enrollments/${id}`,
      );
      return data;
    },
    onSuccess: () => qc.invalidateQueries({ queryKey: academicsKeys.all }),
  });
}

export function useSaveStudentAttendanceSheet() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async (body: {
      sectionId: string;
      academicYearId: string;
      academicTermId?: string | null;
      attendanceDate: string;
      records: {
        studentId: string;
        attendanceStatus: StudentAttendanceStatus;
        note?: string;
      }[];
    }) => {
      const { data } = await api.post("/attendance/student/sheet", body);
      return data;
    },
    onSuccess: () => qc.invalidateQueries({ queryKey: academicsKeys.all }),
  });
}

export function useLockStudentAttendanceSheet() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async (body: {
      sectionId: string;
      academicYearId: string;
      academicTermId?: string | null;
      attendanceDate: string;
    }) => {
      const { data } = await api.post("/attendance/student/sheet/lock", body);
      return data;
    },
    onSuccess: () => qc.invalidateQueries({ queryKey: academicsKeys.all }),
  });
}

export function useMarkAllPresentAttendance() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async (body: {
      sectionId: string;
      academicYearId: string;
      academicTermId?: string | null;
      attendanceDate: string;
    }) => {
      const { data } = await api.post(
        "/attendance/student/sheet/mark-all-present",
        body,
      );
      return data;
    },
    onSuccess: () => qc.invalidateQueries({ queryKey: academicsKeys.all }),
  });
}

export function useCreateAssessment() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async (body: {
      sectionId: string;
      subjectId: string;
      academicYearId: string;
      academicTermId?: string | null;
      title: string;
      assessmentType: AssessmentType;
      assessmentDate: string;
      maxScore: number;
    }) => {
      const { data } = await api.post<Assessment>(
        "/gradebook/assessments",
        body,
      );
      return data;
    },
    onSuccess: () => qc.invalidateQueries({ queryKey: academicsKeys.all }),
  });
}

export function useUpdateAssessment() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async (body: {
      assessmentId: string;
      title?: string;
      assessmentType?: AssessmentType;
      assessmentDate?: string;
      maxScore?: number;
      academicTermId?: string | null;
    }) => {
      const { assessmentId, ...payload } = body;
      const { data } = await api.patch<Assessment>(
        `/gradebook/assessments/${assessmentId}`,
        payload,
      );
      return data;
    },
    onSuccess: () => qc.invalidateQueries({ queryKey: academicsKeys.all }),
  });
}

export function useDeleteAssessment() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async (assessmentId: string) => {
      const { data } = await api.delete<{ deleted: boolean }>(
        `/gradebook/assessments/${assessmentId}`,
      );
      return data;
    },
    onSuccess: () => qc.invalidateQueries({ queryKey: academicsKeys.all }),
  });
}

export function useSaveAssessmentScores() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async (body: {
      assessmentId: string;
      scores: {
        studentId: string;
        score?: number;
        note?: string;
      }[];
    }) => {
      const { assessmentId, scores } = body;
      const { data } = await api.post<AssessmentScoreGrid>(
        `/gradebook/assessments/${assessmentId}/scores`,
        { scores },
      );
      return data;
    },
    onSuccess: () => qc.invalidateQueries({ queryKey: academicsKeys.all }),
  });
}

export function useCreateExamPeriod() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async (body: {
      name: string;
      academicYearId: string;
      academicTermId?: string | null;
      startDate: string;
      endDate: string;
      maxScore: number;
      examStatus?: ExamPeriodStatus;
      sectionIds: string[];
    }) => {
      const { data } = await api.post<ExamPeriod>("/exams/periods", body);
      return data;
    },
    onSuccess: () => qc.invalidateQueries({ queryKey: academicsKeys.all }),
  });
}

export function useUpdateExamPeriodStatus() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async (body: {
      examPeriodId: string;
      examStatus: ExamPeriodStatus;
    }) => {
      const { examPeriodId, examStatus } = body;
      const { data } = await api.patch<ExamPeriod>(
        `/exams/periods/${examPeriodId}/status`,
        { examStatus },
      );
      return data;
    },
    onSuccess: () => qc.invalidateQueries({ queryKey: academicsKeys.all }),
  });
}

export function useSaveExamScores() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async (body: {
      examPeriodId: string;
      sectionId: string;
      subjectId: string;
      academicYearId: string;
      academicTermId?: string | null;
      scores: {
        studentId: string;
        score?: number;
        note?: string;
      }[];
    }) => {
      const { examPeriodId, ...payload } = body;
      const { data } = await api.post<ExamScoreGrid>(
        `/exams/periods/${examPeriodId}/scores`,
        payload,
      );
      return data;
    },
    onSuccess: () => qc.invalidateQueries({ queryKey: academicsKeys.all }),
  });
}

export function useCreateGradingScale() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async (body: {
      name: string;
      isDefault?: boolean;
      bands: {
        label: string;
        remark?: string;
        minScore: number;
        maxScore: number;
        sortOrder: number;
      }[];
    }) => {
      const { data } = await api.post<GradingScale>(
        "/academic-result-rules/grading-scales",
        body,
      );
      return data;
    },
    onSuccess: () => qc.invalidateQueries({ queryKey: academicsKeys.all }),
  });
}

export function useUpdateGradingScale() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async (body: {
      id: string;
      name?: string;
      isDefault?: boolean;
      bands?: {
        label: string;
        remark?: string;
        minScore: number;
        maxScore: number;
        sortOrder: number;
      }[];
    }) => {
      const { id, ...payload } = body;
      const { data } = await api.patch<GradingScale>(
        `/academic-result-rules/grading-scales/${id}`,
        payload,
      );
      return data;
    },
    onSuccess: () => qc.invalidateQueries({ queryKey: academicsKeys.all }),
  });
}

export function useDeleteGradingScale() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async (id: string) => {
      const { data } = await api.delete<{ deleted: boolean }>(
        `/academic-result-rules/grading-scales/${id}`,
      );
      return data;
    },
    onSuccess: () => qc.invalidateQueries({ queryKey: academicsKeys.all }),
  });
}

export function useCreateResultFormula() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async (body: {
      name: string;
      academicYearId: string;
      academicTermId?: string | null;
      classLevelId?: string | null;
      subjectId?: string | null;
      gradingScaleId: string;
      isDefault?: boolean;
      components: {
        componentType: ResultComponentType;
        examPeriodId?: string | null;
        weightPercent: number;
        sortOrder: number;
      }[];
    }) => {
      const { data } = await api.post<ResultFormula>(
        "/academic-result-rules/formulas",
        body,
      );
      return data;
    },
    onSuccess: () => qc.invalidateQueries({ queryKey: academicsKeys.all }),
  });
}

export function useUpdateResultFormula() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async (body: {
      id: string;
      name?: string;
      academicYearId?: string;
      academicTermId?: string | null;
      classLevelId?: string | null;
      subjectId?: string | null;
      gradingScaleId?: string;
      isDefault?: boolean;
      components?: {
        componentType: ResultComponentType;
        examPeriodId?: string | null;
        weightPercent: number;
        sortOrder: number;
      }[];
    }) => {
      const { id, ...payload } = body;
      const { data } = await api.patch<ResultFormula>(
        `/academic-result-rules/formulas/${id}`,
        payload,
      );
      return data;
    },
    onSuccess: () => qc.invalidateQueries({ queryKey: academicsKeys.all }),
  });
}

export function useDeleteResultFormula() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async (id: string) => {
      const { data } = await api.delete<{ deleted: boolean }>(
        `/academic-result-rules/formulas/${id}`,
      );
      return data;
    },
    onSuccess: () => qc.invalidateQueries({ queryKey: academicsKeys.all }),
  });
}

export function usePublishReportCard() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async (body: {
      studentId: string;
      academicYearId: string;
      academicTermId?: string | null;
    }) => {
      const { data } = await api.post<PublishedReportCard>(
        "/report-cards/publish",
        body,
      );
      return data;
    },
    onSuccess: () => qc.invalidateQueries({ queryKey: academicsKeys.all }),
  });
}

export function useBulkPublishReportCards() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async (body: {
      sectionId: string;
      academicYearId: string;
      academicTermId?: string | null;
      skipIncomplete?: boolean;
    }) => {
      const { data } = await api.post<BulkPublishReportCardsResponse>(
        "/report-cards/publish/bulk",
        body,
      );
      return data;
    },
    onSuccess: () => qc.invalidateQueries({ queryKey: academicsKeys.all }),
  });
}

export function useLockPublishedReportCard() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async (id: string) => {
      const { data } = await api.patch<PublishedReportCard>(
        `/report-cards/published/${id}/lock`,
      );
      return data;
    },
    onSuccess: () => qc.invalidateQueries({ queryKey: academicsKeys.all }),
  });
}
