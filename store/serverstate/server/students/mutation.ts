import { useMutation, useQueryClient } from "@tanstack/react-query";
import { api } from "../lib/api-client";
import { studentKeys } from "./queries";

export interface CreateStudentDto {
  firstName: string;
  lastName: string;
  admissionNumber: string;
  dateOfBirth: string;
  gender: string;
  enrollmentDate: string;
}

export type UpdateStudentDto = Partial<CreateStudentDto>;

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
