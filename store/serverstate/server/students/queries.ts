import { queryOptions } from "@tanstack/react-query";
import { api } from "../lib/api-client";

export type StudentsListParams = {
  page?: number;
  limit?: number;
  search?: string;
  status?: string;
};

export type StudentsListResponse = {
  data: unknown[];
  meta: {
    page: number;
    limit: number;
    total: number;
    totalPages: number;
    hasNext: boolean;
    hasPrev: boolean;
  };
};

export type AdmissionNumberYearMode =
  | "NONE"
  | "CALENDAR_YEAR"
  | "ACADEMIC_YEAR";

export type AdmissionNumberResetPolicy =
  | "NEVER"
  | "CALENDAR_YEAR"
  | "ACADEMIC_YEAR";

export type AdmissionNumberSettings = {
  id?: string;
  schoolId: string;
  prefix: string;
  separator: string;
  yearMode: AdmissionNumberYearMode;
  sequencePadding: number;
  resetPolicy: AdmissionNumberResetPolicy;
  nextSequence: number;
  lastResetKey?: string | null;
  preview: string;
};

export const studentKeys = {
  all: ["students"] as const,
  lists: () => [...studentKeys.all, "list"] as const,
  list: (filters?: Record<string, unknown>) =>
    [...studentKeys.lists(), filters] as const,
  details: () => [...studentKeys.all, "detail"] as const,
  detail: (id: string) => [...studentKeys.details(), id] as const,
  admissionNumberSettings: () =>
    [...studentKeys.all, "admission-number-settings"] as const,
};

export const studentsListQueryOptions = (params?: StudentsListParams) =>
  queryOptions({
    queryKey: studentKeys.list(params),
    queryFn: async () => {
      const { data } = await api.get<StudentsListResponse | unknown[]>(
        "/students",
        { params },
      );
      return Array.isArray(data)
        ? {
            data,
            meta: {
              page: 1,
              limit: data.length,
              total: data.length,
              totalPages: 1,
              hasNext: false,
              hasPrev: false,
            },
          }
        : data;
    },
  });

export const studentDetailQueryOptions = (id: string) =>
  queryOptions({
    queryKey: studentKeys.detail(id),
    queryFn: async () => {
      const { data } = await api.get<unknown>(`/students/${id}`);
      return data;
    },
    enabled: Boolean(id),
  });

export const admissionNumberSettingsQueryOptions = () =>
  queryOptions({
    queryKey: studentKeys.admissionNumberSettings(),
    queryFn: async () => {
      const { data } = await api.get<AdmissionNumberSettings>(
        "/students/admission-number/settings",
      );
      return data;
    },
  });

export type StudentAccountStatus = "ACTIVE" | "SUSPENDED" | "REVOKED" | string;

export type StudentAccount = {
  userId: string;
  studentId: string;
  admissionNumber: string;
  email: string | null;
  status: StudentAccountStatus;
  mustChangePassword: boolean;
  createdAt: string;
};

export const studentAccountKeys = {
  all: ["student-accounts"] as const,
  detail: (studentId: string) =>
    [...studentAccountKeys.all, studentId] as const,
};

/** Resolves to null when the student has no login account yet (404). */
export const studentAccountQueryOptions = (studentId: string) =>
  queryOptions({
    queryKey: studentAccountKeys.detail(studentId),
    queryFn: async (): Promise<StudentAccount | null> => {
      try {
        const { data } = await api.get<StudentAccount>(
          `/students/${studentId}/account`,
        );
        return data;
      } catch (e) {
        const status = (e as { response?: { status?: number } }).response
          ?.status;
        if (status === 404) return null;
        throw e;
      }
    },
  });
