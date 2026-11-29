import { useMutation, useQueryClient } from "@tanstack/react-query";
import { api } from "../lib/api-client";
import { parentPortalKeys } from "./queries";

export function useMarkParentAlertViewed() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async (alertId: string) => {
      const { data } = await api.patch<{ id: string; viewedAt: string }>(
        `/parent-portal/alerts/${alertId}/view`,
      );
      return data;
    },
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: parentPortalKeys.all });
    },
  });
}
