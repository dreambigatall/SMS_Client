import { queryOptions } from "@tanstack/react-query";
import { api } from "../lib/api-client";

export type StudentPortalEnrollment = {
  id: string;
  academicYear: { id: string; name: string; isCurrent: boolean } | null;
  section: {
    id: string;
    name: string;
    classLevel: { id: string; name: string } | null;
    stream: { id: string; name: string } | null;
  } | null;
};

export type StudentPortalMe = {
  student: {
    id: string;
    firstName: string;
    lastName: string;
    admissionNumber: string;
    dateOfBirth?: string;
    gender?: string | null;
    enrollmentDate?: string | null;
  };
  currentEnrollment: StudentPortalEnrollment | null;
  enrollments: StudentPortalEnrollment[];
};

export const studentPortalKeys = {
  all: ["student-portal"] as const,
  me: () => [...studentPortalKeys.all, "me"] as const,
};

export const studentPortalMeQueryOptions = () =>
  queryOptions({
    queryKey: studentPortalKeys.me(),
    queryFn: async () => {
      const { data } = await api.get<StudentPortalMe>("/student-portal/me");
      return data;
    },
  });

export function formatSection(
  enrollment: StudentPortalEnrollment | null | undefined,
): string {
  const section = enrollment?.section;
  if (!section) return "Not enrolled";
  return [section.classLevel?.name, section.stream?.name, section.name]
    .filter(Boolean)
    .join(" · ");
}
