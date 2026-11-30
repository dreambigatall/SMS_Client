"use client";

import type { ReactNode } from "react";

type DashboardPageHeaderProps = {
  icon: ReactNode;
  title: string;
  description?: ReactNode;
  extra?: ReactNode;
};

/**
 * Shared page header (DESIGN.md: headline-md title, body-md description,
 * navy-on-light-blue icon tile; actions top-right, stacked on phones).
 */
export function DashboardPageHeader({
  icon,
  title,
  description,
  extra,
}: DashboardPageHeaderProps) {
  return (
    <header className="ds-page-header">
      <div className="ds-page-header__main">
        <span className="ds-page-header__icon" aria-hidden>
          {icon}
        </span>
        <div className="min-w-0">
          <h1 className="ds-page-header__title">{title}</h1>
          {description ? (
            <p className="ds-page-header__description">{description}</p>
          ) : null}
        </div>
      </div>
      {extra ? <div className="ds-page-header__actions">{extra}</div> : null}
    </header>
  );
}
