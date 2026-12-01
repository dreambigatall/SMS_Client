import { queryOptions } from "@tanstack/react-query";
import { rememberSebAttemptPass } from "@/lib/seb";
import { api } from "../lib/api-client";
import type {
  AttemptDetail,
  AttemptSummary,
  OnlineExamDetail,
  OnlineExamStatus,
  OnlineExamSummary,
  StudentAttemptResult,
  StudentAttemptView,
  StudentExamListItem,
  SebSettings,
  RosterRow,
  ScoreLink,
} from "./types";

export const onlineExamKeys = {
  all: ["online-exams"] as const,
  list: (filters?: Record<string, unknown>) =>
    [...onlineExamKeys.all, "list", filters] as const,
  detail: (examId: string) => [...onlineExamKeys.all, "detail", examId] as const,
  attempts: (examId: string) =>
    [...onlineExamKeys.all, "attempts", examId] as const,
  attempt: (examId: string, attemptId: string) =>
    [...onlineExamKeys.all, "attempt", examId, attemptId] as const,
  seb: (examId: string) => [...onlineExamKeys.all, "seb", examId] as const,
  roster: (examId: string) =>
    [...onlineExamKeys.all, "roster", examId] as const,
  scoreLinks: (examId: string) =>
    [...onlineExamKeys.all, "score-links", examId] as const,
  student: ["student-online-exams"] as const,
  studentList: () => [...onlineExamKeys.student, "list"] as const,
  studentAttempt: (attemptId: string) =>
    [...onlineExamKeys.student, "attempt", attemptId] as const,
  studentResult: (attemptId: string) =>
    [...onlineExamKeys.student, "result", attemptId] as const,
};

export const onlineExamsQueryOptions = (filters?: {
  academicYearId?: string;
  subjectId?: string;
  status?: OnlineExamStatus;
}) =>
  queryOptions({
    queryKey: onlineExamKeys.list(filters),
    queryFn: async () => {
      const { data } = await api.get<OnlineExamSummary[]>("/online-exams", {
        params: filters,
      });
      return data;
    },
  });

export const onlineExamDetailQueryOptions = (examId: string) =>
  queryOptions({
    queryKey: onlineExamKeys.detail(examId),
    queryFn: async () => {
      const { data } = await api.get<OnlineExamDetail>(
        `/online-exams/${examId}`,
      );
      return data;
    },
  });

export const onlineExamAttemptsQueryOptions = (examId: string) =>
  queryOptions({
    queryKey: onlineExamKeys.attempts(examId),
    queryFn: async () => {
      const { data } = await api.get<{
        exam: OnlineExamSummary;
        attempts: AttemptSummary[];
      }>(`/online-exams/${examId}/attempts`);
      return data;
    },
  });

export const onlineExamAttemptDetailQueryOptions = (
  examId: string,
  attemptId: string,
) =>
  queryOptions({
    queryKey: onlineExamKeys.attempt(examId, attemptId),
    queryFn: async () => {
      const { data } = await api.get<AttemptDetail>(
        `/online-exams/${examId}/attempts/${attemptId}`,
      );
      return data;
    },
  });

export const studentExamsQueryOptions = () =>
  queryOptions({
    queryKey: onlineExamKeys.studentList(),
    queryFn: async () => {
      const { data } = await api.get<StudentExamListItem[]>(
        "/student/online-exams",
      );
      return data;
    },
    refetchInterval: 60_000,
  });

export const studentAttemptQueryOptions = (attemptId: string) =>
  queryOptions({
    queryKey: onlineExamKeys.studentAttempt(attemptId),
    queryFn: async () => {
      const { data } = await api.get<StudentAttemptView>(
        `/student/exam-attempts/${attemptId}`,
      );
      rememberSebAttemptPass(attemptId, data.sebSessionToken);
      return data;
    },
    // The runner owns its local answer state; don't clobber it on refocus.
    refetchOnWindowFocus: false,
    staleTime: Infinity,
  });

export const studentAttemptResultQueryOptions = (attemptId: string) =>
  queryOptions({
    queryKey: onlineExamKeys.studentResult(attemptId),
    queryFn: async () => {
      const { data } = await api.get<StudentAttemptResult>(
        `/student/exam-attempts/${attemptId}/result`,
      );
      return data;
    },
  });

export const onlineExamSebQueryOptions = (examId: string) =>
  queryOptions({
    queryKey: onlineExamKeys.seb(examId),
    queryFn: async () => {
      const { data } = await api.get<SebSettings>(
        `/online-exams/${examId}/seb`,
      );
      return data;
    },
  });

export const onlineExamRosterQueryOptions = (examId: string) =>
  queryOptions({
    queryKey: onlineExamKeys.roster(examId),
    queryFn: async () => {
      const { data } = await api.get<RosterRow[]>(
        `/online-exams/${examId}/roster`,
      );
      return data;
    },
  });

export const onlineExamScoreLinksQueryOptions = (examId: string) =>
  queryOptions({
    queryKey: onlineExamKeys.scoreLinks(examId),
    queryFn: async () => {
      const { data } = await api.get<ScoreLink[]>(
        `/online-exams/${examId}/score-links`,
      );
      return data;
    },
  });
