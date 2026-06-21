"use client";

import "./academics-list-page.css";
import { BookOutlined, LeftOutlined, RightOutlined } from "@ant-design/icons";
import { Select } from "antd";
import type { ReactNode } from "react";
import { useState } from "react";
import { paginateSlice } from "./academics-utils";

const ACADEMICS_DESCRIPTION =
  "Manage calendar, classes, subjects, staffing, and enrollment from dedicated submenu pages.";

export function AcademicsPageHeader() {
  return (
    <header className="academics-page__header">
      <div className="academics-page__icon">
        <BookOutlined />
      </div>
      <div>
        <h1 className="academics-page__title">Academics</h1>
        <p className="academics-page__subtitle">{ACADEMICS_DESCRIPTION}</p>
      </div>
    </header>
  );
}

type ContextBarProps = {
  yearOptions: { value: string; label: string }[];
  termOptions: { value: string; label: string }[];
  effectiveYearId?: string;
  selectedTermId?: string;
  onYearChange: (value: string) => void;
  onTermChange: (value: string | undefined) => void;
  classLevels: number;
  sections: number;
  subjects: number;
};

export function AcademicsContextBar({
  yearOptions,
  termOptions,
  effectiveYearId,
  selectedTermId,
  onYearChange,
  onTermChange,
  classLevels,
  sections,
  subjects,
}: ContextBarProps) {
  return (
    <section className="academics-page__context">
      <div className="academics-page__context-grid">
        <div className="academics-page__context-field">
          <label className="academics-page__label" htmlFor="academics-year">
            Working academic year
          </label>
          <Select
            id="academics-year"
            className="academics-page__select w-full"
            placeholder="Choose academic year"
            options={yearOptions}
            value={effectiveYearId}
            onChange={onYearChange}
          />
        </div>
        <div className="academics-page__context-field">
          <label className="academics-page__label" htmlFor="academics-term">
            Working term
          </label>
          <Select
            id="academics-term"
            className="academics-page__select w-full"
            allowClear
            placeholder="Optional term context"
            options={termOptions}
            value={selectedTermId}
            onChange={onTermChange}
          />
        </div>
        <div className="academics-page__context-stats">
          <div className="academics-page__stat">
            <div className="academics-page__stat-label">Class levels</div>
            <div className="academics-page__stat-value">{classLevels}</div>
          </div>
          <div className="academics-page__stat">
            <div className="academics-page__stat-label">Sections</div>
            <div className="academics-page__stat-value">{sections}</div>
          </div>
          <div className="academics-page__stat">
            <div className="academics-page__stat-label">Subjects</div>
            <div className="academics-page__stat-value">{subjects}</div>
          </div>
        </div>
      </div>
    </section>
  );
}

export function AcademicsPageShell({ children }: { children: ReactNode }) {
  return <div className="academics-page">{children}</div>;
}

type TabsProps = {
  tabs: { key: string; label: string }[];
  activeKey: string;
  onChange: (key: string) => void;
};

export function AcademicsTabs({ tabs, activeKey, onChange }: TabsProps) {
  return (
    <div className="academics-page__tabs" role="tablist">
      {tabs.map((tab) => (
        <button
          key={tab.key}
          type="button"
          role="tab"
          aria-selected={activeKey === tab.key}
          className={`academics-page__tab ${activeKey === tab.key ? "academics-page__tab--active" : ""}`}
          onClick={() => onChange(tab.key)}
        >
          {tab.label}
        </button>
      ))}
    </div>
  );
}

type ListCardProps = {
  title: string;
  action?: ReactNode;
  tabs?: ReactNode;
  toolbar?: ReactNode;
  children: ReactNode;
  footer?: ReactNode;
};

export function AcademicsListCard({
  title,
  action,
  tabs,
  toolbar,
  children,
  footer,
}: ListCardProps) {
  return (
    <section className="academics-page__card">
      <div className="academics-page__card-head">
        <h2 className="academics-page__card-title">{title}</h2>
        {action ? (
          <div className="academics-page__card-actions">{action}</div>
        ) : null}
      </div>
      {tabs}
      {toolbar}
      {children}
      {footer}
    </section>
  );
}

export function AcademicsTableWrap({ children }: { children: ReactNode }) {
  return <div className="academics-page__table-wrap">{children}</div>;
}

export function StatusBadge({
  active,
  activeLabel = "Current",
  inactiveLabel = "Archive",
}: {
  active: boolean;
  activeLabel?: string;
  inactiveLabel?: string;
}) {
  return (
    <span
      className={`academics-page__badge ${active ? "academics-page__badge--success" : "academics-page__badge--muted"}`}
    >
      {active ? activeLabel : inactiveLabel}
    </span>
  );
}

type PaginationProps = {
  total: number;
  pageSize?: number;
  page: number;
  onPageChange: (page: number) => void;
};

export function AcademicsPagination({
  total,
  pageSize = 8,
  page,
  onPageChange,
}: PaginationProps) {
  if (total <= 0) return null;
  const { showingFrom, showingTo, totalPages, safePage } = paginateSlice(
    Array.from({ length: total }),
    page,
    pageSize,
  );

  return (
    <footer className="academics-page__footer">
      <span style={{ marginRight: "auto", fontSize: 12, fontWeight: 600 }}>
        Showing {showingFrom} to {showingTo} of {total}
      </span>
      <button
        type="button"
        className="academics-page__page-btn"
        disabled={safePage <= 1}
        aria-label="Previous page"
        onClick={() => onPageChange(safePage - 1)}
      >
        <LeftOutlined style={{ fontSize: 14 }} />
      </button>
      <button
        type="button"
        className="academics-page__page-btn academics-page__page-btn--active"
        aria-current="page"
      >
        {safePage}
      </button>
      <button
        type="button"
        className="academics-page__page-btn"
        disabled={safePage >= totalPages}
        aria-label="Next page"
        onClick={() => onPageChange(safePage + 1)}
      >
        <RightOutlined style={{ fontSize: 14 }} />
      </button>
    </footer>
  );
}

export function useTablePage() {
  return useState(1);
}

export function PrimaryButton({
  children,
  disabled,
  onClick,
}: {
  children: ReactNode;
  disabled?: boolean;
  onClick?: () => void;
}) {
  return (
    <button
      type="button"
      className="academics-page__btn-primary"
      disabled={disabled}
      onClick={onClick}
    >
      {children}
    </button>
  );
}
