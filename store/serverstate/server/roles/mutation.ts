import { useMutation, useQueryClient } from "@tanstack/react-query";
import { api } from "../lib/api-client";
import { roleKeys } from "./queries";

export interface CreateRoleDto {
  name: string;
  description?: string;
  permissionIds: string[];
}

export interface UpdateRoleDto {
  name?: string;
  description?: string;
  permissionIds?: string[];
}

export interface UpdateRolePermissionsDto {
  permissionIds: string[];
}

export function useCreateRole() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async (body: CreateRoleDto) => {
      const { data } = await api.post<unknown>("/roles", body);
      return data;
    },
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: roleKeys.all });
    },
  });
}

export function usePatchRole() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async ({
      roleId,
      body,
    }: {
      roleId: string;
      body: UpdateRoleDto;
    }) => {
      const { data } = await api.patch<unknown>(`/roles/${roleId}`, body);
      return data;
    },
    onSuccess: (_, variables) => {
      qc.invalidateQueries({ queryKey: roleKeys.all });
      qc.invalidateQueries({ queryKey: roleKeys.detail(variables.roleId) });
    },
  });
}

export function usePatchRolePermissions() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async ({
      roleId,
      body,
    }: {
      roleId: string;
      body: UpdateRolePermissionsDto;
    }) => {
      const { data } = await api.patch<unknown>(
        `/roles/${roleId}/permissions`,
        body,
      );
      return data;
    },
    onSuccess: (_, variables) => {
      qc.invalidateQueries({ queryKey: roleKeys.all });
      qc.invalidateQueries({ queryKey: roleKeys.detail(variables.roleId) });
    },
  });
}

export function useDeleteRole() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async (roleId: string) => {
      const { data } = await api.delete<{ deleted: boolean }>(
        `/roles/${roleId}`,
      );
      return data;
    },
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: roleKeys.all });
    },
  });
}
