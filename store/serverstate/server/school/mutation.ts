import { useMutation, useQueryClient } from "@tanstack/react-query";
import { getPlatformAdminHeaders } from "@/store/uistate/platform-admin";
import { api } from "../lib/api-client";
import type { SchoolStatus } from "../lib/types";
import { schoolKeys } from "./queries";

export interface RegisterSchoolDto {
  schoolName: string;
  schoolCode: string;
  contactEmail: string;
  ownerFirstName: string;
  ownerLastName: string;
  ownerPassword: string;
}

export interface PatchSchoolDto {
  schoolName?: string;
  schoolCode?: string;
  contactEmail?: string;
}

export interface PatchSchoolStatusDto {
  status: SchoolStatus;
}

export function useRegisterSchool() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async (body: RegisterSchoolDto) => {
      const { data } = await api.post<unknown>("/schools", body);
      return data;
    },
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: schoolKeys.all });
    },
  });
}

export function usePatchSchoolStatus() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async ({
      schoolId,
      body,
    }: {
      schoolId: string;
      body: PatchSchoolStatusDto;
    }) => {
      const admin = getPlatformAdminHeaders();
      const { data } = await api.patch<{ schoolId: string; status: string }>(
        `/schools/${schoolId}/status`,
        body,
        { headers: admin },
      );
      return data;
    },
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: schoolKeys.all });
    },
  });
}

export function usePatchSchool() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async ({
      schoolId,
      body,
    }: {
      schoolId: string;
      body: PatchSchoolDto;
    }) => {
      const admin = getPlatformAdminHeaders();
      const { data } = await api.patch<unknown>(`/schools/${schoolId}`, body, {
        headers: admin,
      });
      return data;
    },
    onSuccess: (_, variables) => {
      qc.invalidateQueries({ queryKey: schoolKeys.all });
      qc.invalidateQueries({ queryKey: schoolKeys.detail(variables.schoolId) });
    },
  });
}

export function useDeleteSchool() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async (schoolId: string) => {
      const admin = getPlatformAdminHeaders();
      const { data } = await api.delete<{ deleted: boolean }>(
        `/schools/${schoolId}`,
        { headers: admin },
      );
      return data;
    },
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: schoolKeys.all });
    },
  });
}
