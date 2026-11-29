import { queryOptions } from "@tanstack/react-query";
import { api } from "../lib/api-client";
import type { ListResponse, PaginationQueryParams } from "../lib/types";
import { getListData } from "../lib/types";

export const inviteCodeKeys = {
  all: ["invite-codes"] as const,
  lists: () => [...inviteCodeKeys.all, "list"] as const,
  details: () => [...inviteCodeKeys.all, "detail"] as const,
  detail: (id: string) => [...inviteCodeKeys.details(), id] as const,
};

export const inviteCodesListQueryOptions = (params?: PaginationQueryParams) =>
  queryOptions({
    queryKey: [...inviteCodeKeys.lists(), params] as const,
    queryFn: async () => {
      const { data } = await api.get<unknown>("/invite-codes", {
        params,
      });
      return getListData<Record<string, unknown>>(data);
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
