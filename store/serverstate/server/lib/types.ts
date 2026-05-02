export interface PaginationQueryParams {
  page?: number;
  limit?: number;
  search?: string;
  status?: string;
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

export type SchoolStatus = "PENDING" | "ACTIVE" | "INACTIVE" | string;
export type UserStatus = "PENDING" | "ACTIVE" | "INACTIVE" | string;
export type ProfileType = "STAFF" | "PARENT";
