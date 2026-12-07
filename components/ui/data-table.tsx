"use client";

import { Empty, Table, type TableProps } from "antd";
import type { ReactNode } from "react";

export type DataTableProps<Row extends object> = TableProps<Row> & {
  /** What an empty table says, e.g. "No subjects yet." */
  emptyText?: ReactNode;
  /** Draws the table in its own bordered, rounded panel. Leave off inside a Card or panel. */
  framed?: boolean;
};

/**
 * Ant Design's Table with the SchoolHub look (header, row lines and hover come from the
 * Table tokens in lib/theme.ts; the frame from design/patterns.css).
 * Unlike a bare Table it has no pagination unless you pass `pagination`.
 */
export function DataTable<Row extends object>({
  emptyText,
  framed = false,
  className,
  pagination = false,
  size = "middle",
  locale,
  ...props
}: DataTableProps<Row>) {
  return (
    <Table<Row>
      className={["ui-table", framed && "ui-table-framed", className].filter(Boolean).join(" ")}
      pagination={pagination}
      size={size}
      locale={
        emptyText === undefined
          ? locale
          : { ...locale, emptyText: <Empty image={Empty.PRESENTED_IMAGE_SIMPLE} description={emptyText} /> }
      }
      {...props}
    />
  );
}
