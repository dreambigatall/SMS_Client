"use client";

import "./styled-directory-table.css";
import { Table, type TableProps } from "antd";

export type DirectoryTableVariant = "academics" | "users" | "staffing";

export type DirectoryTableProps<RecordType extends object> = TableProps<RecordType> & {
  variant?: DirectoryTableVariant;
};

export function DirectoryTable<RecordType extends object>({
  variant = "academics",
  className,
  pagination = false,
  size = "middle",
  ...rest
}: DirectoryTableProps<RecordType>) {
  const variantClass =
    variant === "users"
      ? "directory-table--users"
      : variant === "staffing"
        ? "directory-table--staffing"
        : "directory-table--academics";

  return (
    <Table<RecordType>
      className={["directory-table", variantClass, className]
        .filter(Boolean)
        .join(" ")}
      pagination={pagination}
      size={size}
      {...rest}
    />
  );
}
