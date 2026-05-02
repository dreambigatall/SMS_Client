import { useMutation, useQueryClient } from "@tanstack/react-query";
import { api } from "../lib/api-client";
import type { ProfileType } from "../lib/types";
import { inviteCodeKeys } from "./queries";

export interface GenerateInviteCodeDto {
  roleId: string;
  profileType: ProfileType;
  maxUses: number;
  linkedStudentId?: string;
}

export type PatchInviteCodeDto = Partial<GenerateInviteCodeDto> & {
  maxUses?: number;
};

export function useGenerateInviteCode() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async (body: GenerateInviteCodeDto) => {
      const { data } = await api.post<unknown>(
        "/invite-codes/generate",
        body,
      );
      return data;
    },
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: inviteCodeKeys.all });
    },
  });
}

export function usePatchInviteCode() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async ({
      inviteCodeId,
      body,
    }: {
      inviteCodeId: string;
      body: PatchInviteCodeDto;
    }) => {
      const { data } = await api.patch<unknown>(
        `/invite-codes/${inviteCodeId}`,
        body,
      );
      return data;
    },
    onSuccess: (_, variables) => {
      qc.invalidateQueries({ queryKey: inviteCodeKeys.all });
      qc.invalidateQueries({
        queryKey: inviteCodeKeys.detail(variables.inviteCodeId),
      });
    },
  });
}

export function useDeleteInviteCode() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async (inviteCodeId: string) => {
      const { data } = await api.delete<{ deleted: boolean }>(
        `/invite-codes/${inviteCodeId}`,
      );
      return data;
    },
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: inviteCodeKeys.all });
    },
  });
}
