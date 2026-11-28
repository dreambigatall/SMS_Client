import { useMutation, useQueryClient } from "@tanstack/react-query";
import { api } from "../lib/api-client";
import { studentKeys } from "./queries";
import { academicsKeys } from "../academics/queries";
import type {
  AdmissionNumberResetPolicy,
  AdmissionNumberSettings,
  AdmissionNumberYearMode,
} from "./queries";

export interface CreateStudentDto {
  firstName: string;
  lastName: string;
  admissionNumber: string;
  dateOfBirth: string;
  gender: string;
  enrollmentDate: string;
  entryAcademicYearId?: string;
  entryClassLevelId?: string;
  entryStreamId?: string;
}

export type UpdateStudentDto = Partial<CreateStudentDto>;

export type UpdateAdmissionNumberSettingsDto = {
  prefix: string;
  separator: string;
  yearMode: AdmissionNumberYearMode;
  sequencePadding: number;
  resetPolicy: AdmissionNumberResetPolicy;
  nextSequence?: number;
};

export function useCreateStudent() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async (body: CreateStudentDto) => {
      const { data } = await api.post<unknown>("/students", body);
      return data;
    },
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: studentKeys.all });
    },
  });
}

export function usePatchStudent() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async ({
      studentId,
      body,
    }: {
      studentId: string;
      body: UpdateStudentDto;
    }) => {
      const { data } = await api.patch<unknown>(
        `/students/${studentId}`,
        body,
      );
      return data;
    },
    onSuccess: (_, variables) => {
      qc.invalidateQueries({ queryKey: studentKeys.all });
      qc.invalidateQueries({
        queryKey: studentKeys.detail(variables.studentId),
      });
    },
  });
}

export function useDeleteStudent() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async (studentId: string) => {
      const { data } = await api.delete<{ deleted: boolean }>(
        `/students/${studentId}`,
      );
      return data;
    },
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: studentKeys.all });
    },
  });
}

export function useUpdateAdmissionNumberSettings() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async (body: UpdateAdmissionNumberSettingsDto) => {
      const { data } = await api.patch<AdmissionNumberSettings>(
        "/students/admission-number/settings",
        body,
      );
      return data;
    },
    onSuccess: () => {
      qc.invalidateQueries({
        queryKey: studentKeys.admissionNumberSettings(),
      });
      qc.invalidateQueries({
        queryKey: academicsKeys.onboardingChecklist(),
      });
    },
  });
}

export function useGenerateAdmissionNumber() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async () => {
      const { data } = await api.post<{
        admissionNumber: string;
        nextSequence: number;
      }>("/students/admission-number/generate");
      return data;
    },
    onSuccess: () => {
      qc.invalidateQueries({
        queryKey: studentKeys.admissionNumberSettings(),
      });
    },
  });
}

export type StudentAccountResult = {
  account: import("./queries").StudentAccount;
  temporaryPassword: string | null;
};

export type BulkStudentAccountsResult = {
  created: Array<
    import("./queries").StudentAccount & { temporaryPassword: string }
  >;
  skipped: Array<{ studentId: string; reason: string }>;
  summary: { created: number; skipped: number };
};

export function useCreateStudentAccount() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async ({
      studentId,
      body,
    }: {
      studentId: string;
      body: { email?: string; password?: string };
    }) => {
      const { data } = await api.post<StudentAccountResult>(
        `/students/${studentId}/account`,
        body,
      );
      return data;
    },
    onSuccess: (_data, { studentId }) => {
      qc.invalidateQueries({ queryKey: ["student-accounts", studentId] });
    },
  });
}

export function useResetStudentPassword() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async (studentId: string) => {
      const { data } = await api.post<StudentAccountResult>(
        `/students/${studentId}/account/reset-password`,
      );
      return data;
    },
    onSuccess: (_data, studentId) => {
      qc.invalidateQueries({ queryKey: ["student-accounts", studentId] });
    },
  });
}

export function useUpdateStudentAccountStatus() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async ({
      studentId,
      status,
    }: {
      studentId: string;
      status: "ACTIVE" | "SUSPENDED" | "REVOKED";
    }) => {
      const { data } = await api.patch(
        `/students/${studentId}/account/status`,
        { status },
      );
      return data;
    },
    onSuccess: (_data, { studentId }) => {
      qc.invalidateQueries({ queryKey: ["student-accounts", studentId] });
    },
  });
}

export function useBulkCreateStudentAccounts() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async (
      body: { studentIds: string[] } | { sectionId: string },
    ) => {
      const { data } = await api.post<BulkStudentAccountsResult>(
        "/students/accounts/bulk",
        body,
      );
      return data;
    },
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["student-accounts"] });
    },
  });
}
