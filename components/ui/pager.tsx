"use client";

import {
  Pagination,
  PaginationEllipsis,
  PaginationItem,
  PaginationLink,
  PaginationList,
  PaginationNext,
  PaginationPrevious,
} from "@ui-sdk/react/pagination";

export type PagerProps = {
  /** The current page, from 1. */
  page: number;
  pageSize: number;
  total: number;
  onPageChange: (page: number) => void;
  /** Names the navigation, e.g. "Pending users pages". */
  label: string;
  /** What the rows are, for the count: "pending users" → "11–20 of 34 pending users". */
  noun?: string;
  disabled?: boolean;
};

/** Page links under a list, with "11–20 of 34" beside them. Hidden when everything fits on one page. */
export function Pager({ page, pageSize, total, onPageChange, label, noun, disabled }: PagerProps) {
  if (total <= pageSize) return null;
  const from = (page - 1) * pageSize + 1;
  const to = Math.min(page * pageSize, total);
  return (
    <div className="ui-pager">
      <p className="ui-pager-count">
        {from}–{to} of {total}
        {noun ? ` ${noun}` : ""}
      </p>
      <Pagination
        aria-label={label}
        page={page}
        pageSize={pageSize}
        total={total}
        onPageChange={(next) => onPageChange(next)}
        disabled={disabled}
      >
        <PaginationList>
          {({ items }) => (
            <>
              <PaginationItem>
                <PaginationPrevious aria-label="Previous page" />
              </PaginationItem>
              {items.map((item) => (
                <PaginationItem key={item}>
                  {typeof item === "number" ? <PaginationLink page={item} /> : <PaginationEllipsis />}
                </PaginationItem>
              ))}
              <PaginationItem>
                <PaginationNext aria-label="Next page" />
              </PaginationItem>
            </>
          )}
        </PaginationList>
      </Pagination>
    </div>
  );
}
