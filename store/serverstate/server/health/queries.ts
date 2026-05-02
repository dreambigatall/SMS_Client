import { queryOptions } from "@tanstack/react-query";
import { api } from "../lib/api-client";

export const healthKeys = {
  root: ["health", "root"] as const,
};

export const healthCheckQueryOptions = () =>
  queryOptions({
    queryKey: healthKeys.root,
    queryFn: async () => {
      const { data } = await api.get<unknown>("/");
      return data;
    },
  });
