import { queryOptions } from "@tanstack/react-query";
import { api } from "../lib/api-client";
import type { ListResponse, PaginationQueryParams } from "../lib/types";
import { getListData } from "../lib/types";

export const roleKeys = {
  all: ["roles"] as const,
  lists: () => [...roleKeys.all, "list"] as const,
  details: () => [...roleKeys.all, "detail"] as const,
  detail: (id: string) => [...roleKeys.details(), id] as const,
};

export const rolesListQueryOptions = (params?: PaginationQueryParams) =>
  queryOptions({
    queryKey: [...roleKeys.lists(), params] as const,
    queryFn: async () => {
      const { data } = await api.get<ListResponse<unknown>>("/roles", {
        params,
      });
      return getListData<Record<string, unknown>>(data);
    },
  });

export const roleDetailQueryOptions = (id: string) =>
  queryOptions({
    queryKey: roleKeys.detail(id),
    queryFn: async () => {
      const { data } = await api.get<unknown>(`/roles/${id}`);
      return data;
    },
    enabled: Boolean(id),
  });
