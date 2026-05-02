import { queryOptions } from "@tanstack/react-query";
import type {
  PaginatedResponse,
  PaginationQueryParams,
} from "../lib/types";
import { api } from "../lib/api-client";

export const userKeys = {
  all: ["users"] as const,
  lists: () => [...userKeys.all, "list"] as const,
  list: (params?: PaginationQueryParams) =>
    [...userKeys.lists(), params] as const,
  pending: (params?: PaginationQueryParams) =>
    [...userKeys.all, "pending", params] as const,
  details: () => [...userKeys.all, "detail"] as const,
  detail: (id: string) => [...userKeys.details(), id] as const,
};

export const usersListQueryOptions = (params?: PaginationQueryParams) =>
  queryOptions({
    queryKey: userKeys.list(params),
    queryFn: async () => {
      const { data } = await api.get<PaginatedResponse<Record<string, unknown>>>(
        "/users",
        { params },
      );
      return data;
    },
  });

export const usersPendingQueryOptions = (params?: PaginationQueryParams) =>
  queryOptions({
    queryKey: userKeys.pending(params),
    queryFn: async () => {
      const { data } = await api.get<PaginatedResponse<Record<string, unknown>>>(
        "/users/pending",
        { params },
      );
      return data;
    },
  });

export const userDetailQueryOptions = (id: string) =>
  queryOptions({
    queryKey: userKeys.detail(id),
    queryFn: async () => {
      const { data } = await api.get<Record<string, unknown>>(`/users/${id}`);
      return data;
    },
    enabled: Boolean(id),
  });
