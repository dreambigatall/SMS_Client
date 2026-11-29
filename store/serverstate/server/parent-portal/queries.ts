import { queryOptions } from "@tanstack/react-query";
import { api } from "../lib/api-client";

export type ParentChild = {
  id: string;
  firstName: string;
  lastName: string;
  admissionNumber: string;
};

export type ParentEnrollment = {
  id: string;
  academicYearId: string;
  academicYear: {
    id: string;
    name: string;
    startDate?: string;
    endDate?: string;
  };
  section: {
    id: string;
    name: string;
    classLevel?: { name?: string };
    stream?: { name?: string | null };
  };
};

export type ParentAttendanceTotals = {
  PRESENT: number;
  ABSENT: number;
  LATE: number;
  EXCUSED: number;
};

export type ParentAttendanceReport = {
  student: ParentChild;
  section: ParentEnrollment["section"];
  academicYearId: string;
  dateFrom: string;
  dateTo: string;
  totals: ParentAttendanceTotals;
  records: Array<{
    id: string;
    attendanceStatus: keyof ParentAttendanceTotals;
    note?: string | null;
    attendanceDate: string;
  }>;
};

export type ParentReportCardSummary = {
  id: string;
  reportStatus: string;
  academicYear: { id: string; name: string };
  academicTerm?: { id: string; name: string } | null;
  section: ParentEnrollment["section"];
  averageScore?: string | null;
  isComplete: boolean;
  publishedAt: string;
  lockedAt?: string | null;
};

export type ParentPublishedReportCard = ParentReportCardSummary & {
  student: ParentChild;
  snapshot: Record<string, unknown>;
};

export type ParentAttendanceAlert = {
  id: string;
  alertStatus: string;
  viewedAt?: string | null;
  sentAt?: string | null;
  createdAt: string;
  student: ParentChild;
  attendanceDate?: string | null;
  sectionName?: string | null;
  note?: string | null;
};

export type ParentChildOverview = {
  studentId: string;
  unreadAlertCount: number;
  currentEnrollment?: {
    academicYearId: string;
    section: ParentEnrollment["section"];
  } | null;
  monthAttendance?: {
    dateFrom: string;
    dateTo: string;
    totals: ParentAttendanceTotals;
  } | null;
  latestReportCard?: {
    id: string;
    reportStatus: string;
    academicYear: { id: string; name: string };
    academicTerm?: { id: string; name: string } | null;
    section?: { name?: string };
    averageScore?: string | null;
    publishedAt: string;
  } | null;
};

export const parentPortalKeys = {
  all: ["parent-portal"] as const,
  children: () => [...parentPortalKeys.all, "children"] as const,
  overview: (studentId?: string) =>
    [...parentPortalKeys.all, "overview", studentId ?? "none"] as const,
  alerts: (params?: {
    studentId?: string;
    unreadOnly?: boolean;
  }) => [...parentPortalKeys.all, "alerts", params] as const,
  enrollments: (studentId?: string) =>
    [...parentPortalKeys.all, "enrollments", studentId ?? "none"] as const,
  attendance: (params?: {
    studentId?: string;
    academicYearId?: string;
    dateFrom?: string;
    dateTo?: string;
  }) => [...parentPortalKeys.all, "attendance", params] as const,
  reportCards: (params?: {
    studentId?: string;
    academicYearId?: string;
    academicTermId?: string | null;
  }) => [...parentPortalKeys.all, "report-cards", params] as const,
  publishedReportCard: (params?: {
    studentId?: string;
    academicYearId?: string;
    academicTermId?: string | null;
  }) => [...parentPortalKeys.all, "published-report-card", params] as const,
};

export const parentChildrenQueryOptions = () =>
  queryOptions({
    queryKey: parentPortalKeys.children(),
    queryFn: async () => {
      const { data } = await api.get<ParentChild[]>("/parent-portal/children");
      return data;
    },
  });

export const parentEnrollmentsQueryOptions = (studentId?: string) =>
  queryOptions({
    queryKey: parentPortalKeys.enrollments(studentId),
    queryFn: async () => {
      const { data } = await api.get<ParentEnrollment[]>(
        `/parent-portal/children/${studentId}/enrollments`,
      );
      return data;
    },
    enabled: Boolean(studentId),
  });

export const parentAttendanceQueryOptions = (params: {
  studentId: string;
  academicYearId: string;
  dateFrom: string;
  dateTo: string;
}) =>
  queryOptions({
    queryKey: parentPortalKeys.attendance(params),
    queryFn: async () => {
      const { data } = await api.get<ParentAttendanceReport>(
        `/parent-portal/children/${params.studentId}/attendance`,
        {
          params: {
            academicYearId: params.academicYearId,
            dateFrom: params.dateFrom,
            dateTo: params.dateTo,
          },
        },
      );
      return data;
    },
    enabled: Boolean(
      params.studentId &&
        params.academicYearId &&
        params.dateFrom &&
        params.dateTo,
    ),
  });

export const parentReportCardsQueryOptions = (params: {
  studentId: string;
  academicYearId?: string;
}) =>
  queryOptions({
    queryKey: parentPortalKeys.reportCards(params),
    queryFn: async () => {
      const { data } = await api.get<ParentReportCardSummary[]>(
        `/parent-portal/children/${params.studentId}/report-cards`,
        {
          params: params.academicYearId
            ? { academicYearId: params.academicYearId }
            : undefined,
        },
      );
      return data;
    },
    enabled: Boolean(params.studentId),
  });

export const parentPublishedReportCardQueryOptions = (params: {
  studentId: string;
  academicYearId: string;
  academicTermId?: string | null;
}) =>
  queryOptions({
    queryKey: parentPortalKeys.publishedReportCard(params),
    queryFn: async () => {
      const { data } = await api.get<ParentPublishedReportCard>(
        `/parent-portal/children/${params.studentId}/report-cards/published`,
        {
          params: {
            academicYearId: params.academicYearId,
            academicTermId: params.academicTermId ?? undefined,
          },
        },
      );
      return data;
    },
    enabled: Boolean(params.studentId && params.academicYearId),
  });

export const parentOverviewQueryOptions = (studentId?: string) =>
  queryOptions({
    queryKey: parentPortalKeys.overview(studentId),
    queryFn: async () => {
      const { data } = await api.get<ParentChildOverview>(
        `/parent-portal/children/${studentId}/overview`,
      );
      return data;
    },
    enabled: Boolean(studentId),
  });

export const parentAlertsQueryOptions = (params?: {
  studentId?: string;
  unreadOnly?: boolean;
  limit?: number;
}) =>
  queryOptions({
    queryKey: parentPortalKeys.alerts(params),
    queryFn: async () => {
      const path = params?.studentId
        ? `/parent-portal/children/${params.studentId}/alerts`
        : "/parent-portal/alerts";
      const { data } = await api.get<ParentAttendanceAlert[]>(path, {
        params: {
          unreadOnly: params?.unreadOnly ? true : undefined,
          limit: params?.limit,
        },
      });
      return data;
    },
  });
