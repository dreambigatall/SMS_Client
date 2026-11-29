import { getSessionUser } from "@/store/uistate/user-session";
import dayjs, { type Dayjs } from "dayjs";

export const EMPTY_ROWS: never[] = [];
export const ACADEMICS_PAGE_SIZE = 8;

export function useHasPermission(permission: string) {
  const user = getSessionUser();
  return Boolean(user?.permissions?.includes(permission));
}

export function optionFromName(row: { id: string; name: string }) {
  return { value: row.id, label: row.name };
}

export function toApiDate(value: unknown) {
  if (value && typeof value === "object" && "format" in value) {
    const maybeDayjs = value as { format: (fmt: string) => string };
    return maybeDayjs.format("YYYY-MM-DD");
  }
  return String(value ?? "");
}

export function useClientPagination<T>(items: T[], pageSize = ACADEMICS_PAGE_SIZE) {
  const total = items.length;
  const totalPages = Math.max(1, Math.ceil(total / pageSize));
  return { total, totalPages, pageSize };
}

export function paginateSlice<T>(
  items: T[],
  page: number,
  pageSize = ACADEMICS_PAGE_SIZE,
) {
  const totalPages = Math.max(1, Math.ceil(items.length / pageSize));
  const safePage = Math.min(Math.max(1, page), totalPages);
  const slice = items.slice((safePage - 1) * pageSize, safePage * pageSize);
  const showingFrom = items.length === 0 ? 0 : (safePage - 1) * pageSize + 1;
  const showingTo = Math.min(safePage * pageSize, items.length);
  return { slice, safePage, totalPages, showingFrom, showingTo };
}

export function isDateInOccupiedRanges(
  date: Dayjs,
  ranges: { start: Dayjs; end: Dayjs }[],
) {
  return ranges.some(
    (range) =>
      (date.isAfter(range.start, "day") || date.isSame(range.start, "day")) &&
      (date.isBefore(range.end, "day") || date.isSame(range.end, "day")),
  );
}

export function buildOccupiedTermRanges(
  terms: { startDate: string; endDate: string }[],
) {
  return terms
    .map((term) => ({
      start: dayjs(term.startDate),
      end: dayjs(term.endDate),
    }))
    .filter((range) => range.start.isValid() && range.end.isValid());
}
