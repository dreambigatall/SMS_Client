import { queryOptions } from "@tanstack/react-query";
import { api } from "../lib/api-client";

export const studentKeys = {
  all: ["students"] as const,
  lists: () => [...studentKeys.all, "list"] as const,
  list: (filters?: Record<string, unknown>) =>
    [...studentKeys.lists(), filters] as const,
  details: () => [...studentKeys.all, "detail"] as const,
  detail: (id: string) => [...studentKeys.details(), id] as const,
};

export const studentsListQueryOptions = () =>
  queryOptions({
    queryKey: studentKeys.list(),
    queryFn: async () => {
      const { data } = await api.get<unknown[]>("/students");
      return data;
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
