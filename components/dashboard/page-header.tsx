"use client";

import { Typography } from "antd";
import type { ReactNode } from "react";

type DashboardPageHeaderProps = {
  icon: ReactNode;
  title: string;
  description?: ReactNode;
  extra?: ReactNode;
};

/**
 * Shared hero-style header for dashboard routes (matches platform-admin polish).
 */
export function DashboardPageHeader({
  icon,
  title,
  description,
  extra,
}: DashboardPageHeaderProps) {
  return (
    <div className="mb-6 flex flex-col gap-4 md:mb-8 md:flex-row md:items-start md:justify-between">
      <div className="flex gap-3 md:gap-4">
        <span className="mt-0.5 flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-teal-600 text-lg text-white shadow-md shadow-teal-900/15 md:h-11 md:w-11 md:text-xl">
          {icon}
        </span>
        <div>
          <Typography.Title level={4} className="!mb-1 !mt-0 md:!text-xl">
            {title}
          </Typography.Title>
          {description ? (
            <Typography.Paragraph
              type="secondary"
              className="!mb-0 max-w-2xl text-[15px] leading-relaxed"
            >
              {description}
            </Typography.Paragraph>
          ) : null}
        </div>
      </div>
      {extra ? <div className="shrink-0 md:pt-1">{extra}</div> : null}
    </div>
  );
}
