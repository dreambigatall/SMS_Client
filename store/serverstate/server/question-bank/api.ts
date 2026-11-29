import {
  queryOptions,
  useMutation,
  useQueryClient,
} from "@tanstack/react-query";
import { api } from "../lib/api-client";
import type { PaginatedResponse } from "../lib/types";
import { onlineExamKeys } from "../online-exams/queries";
import type {
  OnlineExamDetail,
  OnlineExamQuestion,
  OnlineQuestionType,
  QuestionOption,
} from "../online-exams/types";

export type QuestionDifficulty = "EASY" | "MEDIUM" | "HARD";

export type BankQuestion = {
  id: string;
  subject: { id: string; name: string | null };
  classLevel: { id: string; name: string } | null;
  type: OnlineQuestionType;
  prompt: string;
  options: QuestionOption[];
  correctOptionIds: string[];
  acceptedAnswers: string[];
  points: number;
  explanation: string | null;
  difficulty: QuestionDifficulty | null;
  tags: string[];
  usageCount: number;
  lastUsedAt: string | null;
  createdBy: { id: string; firstName?: string; lastName?: string };
  createdAt: string;
  updatedAt: string;
  canEdit: boolean;
};

export type BankQuery = {
  subjectId?: string;
  classLevelId?: string;
  type?: OnlineQuestionType;
  difficulty?: QuestionDifficulty;
  tag?: string;
  search?: string;
  mine?: "true";
  page?: number;
  limit?: number;
};

export type BankQuestionInput = OnlineExamQuestion & {
  classLevelId?: string | null;
  difficulty?: QuestionDifficulty | null;
  tags?: string[];
};

export const DIFFICULTY_LABELS: Record<QuestionDifficulty, string> = {
  EASY: "Easy",
  MEDIUM: "Medium",
  HARD: "Hard",
};

export const questionBankKeys = {
  all: ["question-bank"] as const,
  list: (query: BankQuery) => [...questionBankKeys.all, "list", query] as const,
  tags: (subjectId?: string) =>
    [...questionBankKeys.all, "tags", subjectId] as const,
};

export const questionBankQueryOptions = (query: BankQuery) =>
  queryOptions({
    queryKey: questionBankKeys.list(query),
    queryFn: async () => {
      const { data } = await api.get<PaginatedResponse<BankQuestion>>(
        "/question-bank",
        { params: query },
      );
      return data;
    },
    placeholderData: (previous) => previous,
  });

export const questionBankTagsQueryOptions = (subjectId?: string) =>
  queryOptions({
    queryKey: questionBankKeys.tags(subjectId),
    queryFn: async () => {
      const { data } = await api.get<string[]>("/question-bank/tags", {
        params: subjectId ? { subjectId } : undefined,
      });
      return data;
    },
  });

/** Shape the API expects for one question (bank or exam). */
function toQuestionBody(q: OnlineExamQuestion) {
  return {
    type: q.type,
    prompt: q.prompt,
    options: q.type === "TRUE_FALSE" ? undefined : q.options,
    correctOptionIds: q.type === "SHORT_ANSWER" ? undefined : q.correctOptionIds,
    acceptedAnswers: q.type === "SHORT_ANSWER" ? q.acceptedAnswers : undefined,
    points: q.points,
    explanation: q.explanation || undefined,
  };
}

export function useSaveBankQuestion() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async ({
      id,
      subjectId,
      question,
    }: {
      id?: string;
      subjectId: string;
      question: BankQuestionInput;
    }) => {
      const body = {
        ...toQuestionBody(question),
        classLevelId: question.classLevelId ?? undefined,
        difficulty: question.difficulty ?? undefined,
        tags: question.tags ?? [],
      };
      const { data } = id
        ? await api.patch<BankQuestion>(`/question-bank/${id}`, body)
        : await api.post<BankQuestion>("/question-bank", { ...body, subjectId });
      return data;
    },
    onSuccess: () => qc.invalidateQueries({ queryKey: questionBankKeys.all }),
  });
}

export function useDeleteBankQuestion() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async (id: string) => {
      await api.delete(`/question-bank/${id}`);
    },
    onSuccess: () => qc.invalidateQueries({ queryKey: questionBankKeys.all }),
  });
}

export function useImportBankQuestions() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async ({
      examId,
      bankItemIds,
    }: {
      examId: string;
      bankItemIds: string[];
    }) => {
      const { data } = await api.post<OnlineExamDetail>(
        `/online-exams/${examId}/questions/import`,
        { bankItemIds },
      );
      return data;
    },
    onSuccess: (data) => {
      qc.setQueryData(onlineExamKeys.detail(data.id), data);
      void qc.invalidateQueries({ queryKey: questionBankKeys.all });
      void qc.invalidateQueries({ queryKey: [...onlineExamKeys.all, "list"] });
    },
  });
}

export function useSaveExamToBank() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async ({
      examId,
      tags,
      difficulty,
    }: {
      examId: string;
      tags?: string[];
      difficulty?: QuestionDifficulty;
    }) => {
      const { data } = await api.post<{ saved: number; duplicates: number }>(
        `/online-exams/${examId}/questions/save-to-bank`,
        { tags, difficulty },
      );
      return data;
    },
    onSuccess: () => qc.invalidateQueries({ queryKey: questionBankKeys.all }),
  });
}
