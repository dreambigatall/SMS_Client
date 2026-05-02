import { queryOptions } from "@tanstack/react-query";
import { getPlatformAdminHeaders } from "@/store/uistate/platform-admin";
import { api } from "../lib/api-client";

export const schoolKeys = {
  all: ["schools"] as const,
  lists: () => [...schoolKeys.all, "list"] as const,
  list: (filters?: Record<string, unknown>) =>
    [...schoolKeys.lists(), filters] as const,
  details: () => [...schoolKeys.all, "detail"] as const,
  detail: (id: string) => [...schoolKeys.details(), id] as const,
};

export const schoolsListQueryOptions = () =>
  queryOptions({
    queryKey: schoolKeys.list(),
    queryFn: async () => {
      const admin = getPlatformAdminHeaders();
      const { data } = await api.get<unknown[]>("/schools", {
        headers: admin,
      });
      return data;
    },
  });

export const schoolDetailQueryOptions = (id: string) =>
  queryOptions({
    queryKey: schoolKeys.detail(id),
    queryFn: async () => {
      const admin = getPlatformAdminHeaders();
      const { data } = await api.get<unknown>(`/schools/${id}`, {
        headers: admin,
      });
      return data;
    },
    enabled: Boolean(id),
  });
