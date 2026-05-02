import { queryOptions } from "@tanstack/react-query";
import { api } from "../lib/api-client";

export const inviteCodeKeys = {
  all: ["invite-codes"] as const,
  lists: () => [...inviteCodeKeys.all, "list"] as const,
  details: () => [...inviteCodeKeys.all, "detail"] as const,
  detail: (id: string) => [...inviteCodeKeys.details(), id] as const,
};

export const inviteCodesListQueryOptions = () =>
  queryOptions({
    queryKey: inviteCodeKeys.lists(),
    queryFn: async () => {
      const { data } = await api.get<unknown[]>("/invite-codes");
      return data;
    },
  });

export const inviteCodeDetailQueryOptions = (id: string) =>
  queryOptions({
    queryKey: inviteCodeKeys.detail(id),
    queryFn: async () => {
      const { data } = await api.get<unknown>(`/invite-codes/${id}`);
      return data;
    },
    enabled: Boolean(id),
  });
