import { queryOptions } from "@tanstack/react-query";
import { api } from "../lib/api-client";

export const roleKeys = {
  all: ["roles"] as const,
  lists: () => [...roleKeys.all, "list"] as const,
  details: () => [...roleKeys.all, "detail"] as const,
  detail: (id: string) => [...roleKeys.details(), id] as const,
};

export const rolesListQueryOptions = () =>
  queryOptions({
    queryKey: roleKeys.lists(),
    queryFn: async () => {
      const { data } = await api.get<unknown[]>("/roles");
      return data;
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
