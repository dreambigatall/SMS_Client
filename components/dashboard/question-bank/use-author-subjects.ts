"use client";

import { PERMISSIONS } from "@/lib/constants";
import {
  subjectsQueryOptions,
  teacherAssignmentsMeQueryOptions,
} from "@/store/serverstate/server/academics/queries";
import { getSessionUser } from "@/store/uistate/user-session";
import { useQuery } from "@tanstack/react-query";
import { useMemo, useState } from "react";

/**
 * Subjects the signed-in user can use in the question bank: every subject
 * for managers, otherwise the subjects they teach.
 */
export function useAuthorSubjects() {
  const [canManageAll] = useState(() =>
    Boolean(
      getSessionUser()?.permissions?.includes(PERMISSIONS.MANAGE_ONLINE_EXAMS),
    ),
  );
  const subjectsQuery = useQuery({
    ...subjectsQueryOptions(),
    enabled: canManageAll,
  });
  const mineQuery = useQuery({
    ...teacherAssignmentsMeQueryOptions(),
    enabled: !canManageAll,
  });

  const options = useMemo(() => {
    if (canManageAll) {
      return (subjectsQuery.data ?? []).map((s) => ({
        value: s.id,
        label: s.name,
      }));
    }
    const map = new Map<string, string>();
    for (const a of mineQuery.data ?? []) {
      const id = a.subject?.id ?? a.subjectId;
      if (id) map.set(id, a.subject?.name ?? "Subject");
    }
    return [...map].map(([value, label]) => ({ value, label }));
  }, [canManageAll, mineQuery.data, subjectsQuery.data]);

  return {
    options,
    loading: subjectsQuery.isFetching || mineQuery.isFetching,
    canManageAll,
  };
}
