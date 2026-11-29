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

export interface PatchUserRolesDto {
  roleIds: string[];
}

export interface UserStatusMutationResponse {
  userId: string;
  status: string;
  tokenVersion?: number;
}

export interface UserRolesMutationResponse {
  userId: string;
  roleId: string;
  roleIds: string[];
  roles: { id: string; name: string }[];
  tokenVersion?: number;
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
      const { data } = await api.patch<UserStatusMutationResponse>(
        `/users/${userId}`,
        body,
      );
      return data;
    },
    onSuccess: (_, variables) => {
      qc.invalidateQueries({ queryKey: userKeys.all });
      qc.invalidateQueries({ queryKey: userKeys.detail(variables.userId) });
      qc.refetchQueries({ queryKey: userKeys.lists(), type: "active" });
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

export function usePatchUserRoles() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async ({
      userId,
      body,
    }: {
      userId: string;
      body: PatchUserRolesDto;
    }) => {
      const { data } = await api.patch<UserRolesMutationResponse>(
        `/users/${userId}/roles`,
        body,
      );
      return data;
    },
    onSuccess: (_, variables) => {
      qc.invalidateQueries({ queryKey: userKeys.all });
      qc.invalidateQueries({ queryKey: userKeys.detail(variables.userId) });
      qc.refetchQueries({ queryKey: userKeys.lists(), type: "active" });
    },
  });
}

export function useDeleteUser() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async (userId: string) => {
      const { data } = await api.delete<unknown>(`/users/${userId}`);
      return data;
    },
    onSuccess: (_, userId) => {
      qc.invalidateQueries({ queryKey: userKeys.all });
      qc.invalidateQueries({ queryKey: userKeys.detail(userId) });
    },
  });
}

export function useLinkParentStudent() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async ({
      userId,
      studentId,
    }: {
      userId: string;
      studentId: string;
    }) => {
      const { data } = await api.post<{
        id: string;
        firstName: string;
        lastName: string;
        admissionNumber: string;
      }>(`/users/${userId}/parent-students`, { studentId });
      return data;
    },
    onSuccess: (_, variables) => {
      qc.invalidateQueries({ queryKey: userKeys.all });
      qc.invalidateQueries({ queryKey: userKeys.detail(variables.userId) });
    },
  });
}

export function useUnlinkParentStudent() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async ({
      userId,
      studentId,
    }: {
      userId: string;
      studentId: string;
    }) => {
      const { data } = await api.delete<{ unlinked: boolean; studentId: string }>(
        `/users/${userId}/parent-students/${studentId}`,
      );
      return data;
    },
    onSuccess: (_, variables) => {
      qc.invalidateQueries({ queryKey: userKeys.all });
      qc.invalidateQueries({ queryKey: userKeys.detail(variables.userId) });
    },
  });
}
