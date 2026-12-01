import { useMutation, useQueryClient } from "@tanstack/react-query";
import { rememberSebAttemptPass } from "@/lib/seb";
import { api } from "../lib/api-client";
import { onlineExamKeys } from "./queries";
import type {
  AnswerValue,
  AttemptDetail,
  CreateOnlineExamDto,
  OnlineExamDetail,
  OnlineExamQuestion,
  OnlineExamStatus,
  StudentAttemptResult,
  StudentAttemptView,
  UpdateOnlineExamDto,
  SebLaunch,
  SebSettings,
  SebGeneratorOptions,
  AttemptPolicy,
  PushScoresResult,
  ScoreTargetType,
} from "./types";

export function useCreateOnlineExam() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async (body: CreateOnlineExamDto) => {
      const { data } = await api.post<OnlineExamDetail>("/online-exams", body);
      return data;
    },
    onSuccess: () => qc.invalidateQueries({ queryKey: onlineExamKeys.all }),
  });
}

function useExamDetailMutation<TVars>(
  request: (vars: TVars) => Promise<OnlineExamDetail>,
) {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: request,
    onSuccess: (data) => {
      qc.setQueryData(onlineExamKeys.detail(data.id), data);
      void qc.invalidateQueries({ queryKey: [...onlineExamKeys.all, "list"] });
    },
  });
}

export function useUpdateOnlineExam() {
  return useExamDetailMutation(
    async ({ examId, body }: { examId: string; body: UpdateOnlineExamDto }) => {
      const { data } = await api.patch<OnlineExamDetail>(
        `/online-exams/${examId}`,
        body,
      );
      return data;
    },
  );
}

export function useReplaceOnlineExamQuestions() {
  return useExamDetailMutation(
    async ({
      examId,
      questions,
    }: {
      examId: string;
      questions: OnlineExamQuestion[];
    }) => {
      const { data } = await api.put<OnlineExamDetail>(
        `/online-exams/${examId}/questions`,
        {
          questions: questions.map((q) => ({
            type: q.type,
            prompt: q.prompt,
            options: q.type === "TRUE_FALSE" ? undefined : q.options,
            correctOptionIds:
              q.type === "SHORT_ANSWER" ? undefined : q.correctOptionIds,
            acceptedAnswers:
              q.type === "SHORT_ANSWER" ? q.acceptedAnswers : undefined,
            points: q.points,
            explanation: q.explanation || undefined,
          })),
        },
      );
      return data;
    },
  );
}

export function useUpdateOnlineExamStatus() {
  return useExamDetailMutation(
    async ({ examId, status }: { examId: string; status: OnlineExamStatus }) => {
      const { data } = await api.patch<OnlineExamDetail>(
        `/online-exams/${examId}/status`,
        { status },
      );
      return data;
    },
  );
}

export function useDeleteOnlineExam() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async (examId: string) => {
      await api.delete(`/online-exams/${examId}`);
    },
    onSuccess: () => qc.invalidateQueries({ queryKey: onlineExamKeys.all }),
  });
}

export function useGradeAttempt() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async ({
      examId,
      attemptId,
      grades,
    }: {
      examId: string;
      attemptId: string;
      grades: Array<{
        questionId: string;
        awardedPoints: number;
        feedback?: string;
      }>;
    }) => {
      const { data } = await api.patch<AttemptDetail>(
        `/online-exams/${examId}/attempts/${attemptId}/grades`,
        { grades },
      );
      return data;
    },
    onSuccess: (data, { examId, attemptId }) => {
      qc.setQueryData(onlineExamKeys.attempt(examId, attemptId), data);
      void qc.invalidateQueries({ queryKey: onlineExamKeys.attempts(examId) });
    },
  });
}

// ---- student

export function useStartAttempt() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async (examId: string) => {
      const { data } = await api.post<StudentAttemptView>(
        `/student/online-exams/${examId}/attempts`,
      );
      rememberSebAttemptPass(data.attempt.id, data.sebSessionToken);
      return data;
    },
    onSuccess: (data) => {
      qc.setQueryData(onlineExamKeys.studentAttempt(data.attempt.id), data);
      void qc.invalidateQueries({ queryKey: onlineExamKeys.studentList() });
    },
  });
}

export async function saveAttemptAnswer(
  attemptId: string,
  questionId: string,
  answer: AnswerValue,
) {
  const { data } = await api.put<{ questionId: string; savedAt: string }>(
    `/student/exam-attempts/${attemptId}/answers/${questionId}`,
    { answer },
  );
  return data;
}

export async function reportAttemptEvent(
  attemptId: string,
  type:
    | "FOCUS_LOST"
    | "FOCUS_RETURNED"
    | "FULLSCREEN_EXIT"
    | "COPY_PASTE_BLOCKED"
    | "RECONNECTED",
  details?: Record<string, unknown>,
) {
  try {
    await api.post(`/student/exam-attempts/${attemptId}/events`, {
      type,
      details,
    });
  } catch {
    // Telemetry must never interrupt the exam.
  }
}

export function useSubmitAttempt() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async (attemptId: string) => {
      const { data } = await api.post<StudentAttemptResult>(
        `/student/exam-attempts/${attemptId}/submit`,
      );
      return data;
    },
    onSuccess: (data, attemptId) => {
      qc.setQueryData(onlineExamKeys.studentResult(attemptId), data);
      void qc.invalidateQueries({ queryKey: onlineExamKeys.student });
    },
  });
}

// ---- Safe Exam Browser

function useSebSettingsMutation<TVars>(
  request: (vars: TVars) => Promise<SebSettings>,
) {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: request,
    onSuccess: (data) => {
      qc.setQueryData(onlineExamKeys.seb(data.examId), data);
      void qc.invalidateQueries({
        queryKey: onlineExamKeys.detail(data.examId),
      });
      void qc.invalidateQueries({ queryKey: [...onlineExamKeys.all, "list"] });
    },
  });
}

export function useUpdateSebSettings() {
  return useSebSettingsMutation(
    async ({
      examId,
      body,
    }: {
      examId: string;
      body: {
        sebRequired?: boolean;
        configKeys?: string[];
        browserExamKeys?: string[];
      };
    }) => {
      const { data } = await api.patch<SebSettings>(
        `/online-exams/${examId}/seb`,
        body,
      );
      return data;
    },
  );
}

export function useUploadSebConfig() {
  return useSebSettingsMutation(
    async ({ examId, file }: { examId: string; file: File }) => {
      const form = new FormData();
      form.append("file", file);
      const { data } = await api.post<SebSettings>(
        `/online-exams/${examId}/seb/config-file`,
        form,
        { headers: { "Content-Type": "multipart/form-data" } },
      );
      return data;
    },
  );
}

export function useRemoveSebConfig() {
  return useSebSettingsMutation(async (examId: string) => {
    const { data } = await api.delete<SebSettings>(
      `/online-exams/${examId}/seb/config-file`,
    );
    return data;
  });
}

/** Asks the API for a short-lived sebs:// link for this exam. */
export async function requestSebLaunch(examId: string) {
  const { data } = await api.post<SebLaunch>(
    `/student/online-exams/${examId}/seb-launch`,
  );
  return data;
}

// ---- gradebook integration and extra time

export function usePushScores() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async ({
      examId,
      body,
    }: {
      examId: string;
      body: {
        target: ScoreTargetType;
        examPeriodId?: string;
        attemptPolicy?: AttemptPolicy;
        missingAs?: "SKIP" | "ZERO";
      };
    }) => {
      const { data } = await api.post<PushScoresResult>(
        `/online-exams/${examId}/push-scores`,
        body,
      );
      return data;
    },
    onSuccess: (_data, { examId }) => {
      void qc.invalidateQueries({ queryKey: onlineExamKeys.scoreLinks(examId) });
      // Gradebook / exam score screens read these.
      void qc.invalidateQueries({ queryKey: ["academics"] });
    },
  });
}

export function useSetAccommodation() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async ({
      examId,
      studentId,
      extraMinutes,
      note,
    }: {
      examId: string;
      studentId: string;
      extraMinutes: number;
      note?: string;
    }) => {
      const { data } = await api.put(`/online-exams/${examId}/accommodations`, {
        studentId,
        extraMinutes,
        note,
      });
      return data;
    },
    onSuccess: (_data, { examId }) =>
      qc.invalidateQueries({ queryKey: onlineExamKeys.roster(examId) }),
  });
}

export function useExtendAttempt() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async ({
      examId,
      attemptId,
      minutes,
      reason,
    }: {
      examId: string;
      attemptId: string;
      minutes: number;
      reason?: string;
    }) => {
      const { data } = await api.post<{ deadlineAt: string }>(
        `/online-exams/${examId}/attempts/${attemptId}/extend`,
        { minutes, reason },
      );
      return data;
    },
    onSuccess: (_data, { examId, attemptId }) => {
      void qc.invalidateQueries({ queryKey: onlineExamKeys.attempts(examId) });
      void qc.invalidateQueries({
        queryKey: onlineExamKeys.attempt(examId, attemptId),
      });
    },
  });
}

/** Lightweight poll used by the exam runner to pick up time extensions. */
export async function fetchAttemptStatus(attemptId: string) {
  const { data } = await api.get<{
    attemptId: string;
    status: string;
    deadlineAt: string;
    serverTime: string;
  }>(`/student/exam-attempts/${attemptId}/status`);
  return data;
}

export function useGenerateSebConfig() {
  return useSebSettingsMutation(
    async ({
      examId,
      options,
      requireSeb,
    }: {
      examId: string;
      options: SebGeneratorOptions;
      requireSeb: boolean;
    }) => {
      const { data } = await api.post<SebSettings>(
        `/online-exams/${examId}/seb/generate`,
        { ...options, requireSeb },
      );
      return data;
    },
  );
}

/** Downloads the exam's current .seb file (to check it in SEB Config Tool). */
export async function downloadSebConfig(examId: string, fileName: string) {
  const response = await api.get<Blob>(
    `/online-exams/${examId}/seb/config-file`,
    { responseType: "blob" },
  );
  const url = URL.createObjectURL(response.data);
  const link = document.createElement("a");
  link.href = url;
  link.download = fileName;
  link.click();
  URL.revokeObjectURL(url);
}
