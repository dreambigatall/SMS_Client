import { useMutation, useQueryClient } from "@tanstack/react-query";
import { api } from "../lib/api-client";
import type { UserStatus } from "../lib/types";
import { userKeys } from "./queries";

export interface PatchUserDto {
  status?: UserStatus;
}

export interface PatchStaffProfileDto {
  employeeId?: string;
  department?: string;
  designation?: string;
  joiningDate?: string;
  salaryGrade?: string;
}

export interface PatchParentProfileDto {
  occupation?: string;
  homeAddress?: string;
  nationalId?: string;
}

export function usePatchUser() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async ({
      userId,
      body,
    }: {
      userId: string;
      body: PatchUserDto;
    }) => {
      const { data } = await api.patch<{ userId: string; status: string }>(
        `/users/${userId}`,
        body,
      );
      return data;
    },
    onSuccess: (_, variables) => {
      qc.invalidateQueries({ queryKey: userKeys.all });
      qc.invalidateQueries({ queryKey: userKeys.detail(variables.userId) });
    },
  });
}

export function usePatchUserStaffProfile() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async ({
      userId,
      body,
    }: {
      userId: string;
      body: PatchStaffProfileDto;
    }) => {
      const { data } = await api.patch<unknown>(
        `/users/${userId}/staff-profile`,
        body,
      );
      return data;
    },
    onSuccess: (_, variables) => {
      qc.invalidateQueries({ queryKey: userKeys.all });
      qc.invalidateQueries({ queryKey: userKeys.detail(variables.userId) });
    },
  });
}

export function usePatchUserParentProfile() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async ({
      userId,
      body,
    }: {
      userId: string;
      body: PatchParentProfileDto;
    }) => {
      const { data } = await api.patch<unknown>(
        `/users/${userId}/parent-profile`,
        body,
      );
      return data;
    },
    onSuccess: (_, variables) => {
      qc.invalidateQueries({ queryKey: userKeys.all });
      qc.invalidateQueries({ queryKey: userKeys.detail(variables.userId) });
    },
  });
}
