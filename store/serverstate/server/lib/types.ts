export interface PaginationQueryParams {
  page?: number;
  limit?: number;
  search?: string;
  status?: string;
  userType?: string;
  sortBy?: string;
  sortOrder?: "ASC" | "DESC";
}

export interface PaginatedMeta {
  page: number;
  limit: number;
  total: number;
  totalPages: number;
  hasNext: boolean;
  hasPrev: boolean;
}

export interface PaginatedResponse<T> {
  data: T[];
  meta: PaginatedMeta;
}

export type ListResponse<T> = T[] | PaginatedResponse<T>;

const LIST_ARRAY_KEYS = [
  "data",
  "items",
  "results",
  "rows",
  "inviteCodes",
  "invite_codes",
] as const;

export function getListData<T>(payload: ListResponse<T> | unknown): T[] {
  if (!payload) return [];
  if (Array.isArray(payload)) return payload as T[];

  if (typeof payload !== "object") return [];

  const record = payload as Record<string, unknown>;
  for (const key of LIST_ARRAY_KEYS) {
    const value = record[key];
    if (Array.isArray(value)) return value as T[];
    if (value && typeof value === "object" && !Array.isArray(value)) {
      const nested = getListData<T>(value);
      if (nested.length > 0) return nested;
    }
  }

  return [];
}

export type SchoolStatus = "PENDING" | "ACTIVE" | "INACTIVE" | string;
export type UserStatus = "PENDING" | "ACTIVE" | "INACTIVE" | string;
export type ProfileType = "STAFF" | "PARENT" | "STUDENT";
