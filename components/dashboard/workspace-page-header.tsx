"use client";

import { LeftOutlined } from "@ant-design/icons";
import { Button, Typography } from "antd";
import Link from "next/link";
import type { ReactNode } from "react";

type WorkspacePageHeaderProps = {
  icon: ReactNode;
  title: string;
  description?: string;
  backHref?: string;
  extra?: ReactNode;
};

export function WorkspacePageHeader({
  icon,
  title,
  description,
  backHref,
  extra,
}: WorkspacePageHeaderProps) {
  return (
    <div className="mb-6 flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
      <div className="flex items-start gap-3">
        {backHref ? (
          <Link href={backHref} className="mt-1 shrink-0">
            <Button
              type="text"
              shape="circle"
              icon={<LeftOutlined />}
              aria-label="Go back"
              className="!border !border-[var(--ds-border)] !bg-white hover:!bg-[var(--ds-surface-container-low)]"
            />
          </Link>
        ) : null}
        <span
          className="flex h-11 w-11 shrink-0 items-center justify-center rounded-md text-lg text-white"
          style={{ background: "var(--ds-primary)" }}
        >
          {icon}
        </span>
        <div className="min-w-0 pt-0.5">
          <Typography.Title
            level={3}
            className="!mb-1 !mt-0 !text-[24px] !font-semibold !leading-8"
            style={{ color: "var(--ds-on-surface)" }}
          >
            {title}
          </Typography.Title>
          {description ? (
            <Typography.Paragraph
              className="!mb-0 max-w-2xl text-sm leading-5"
              style={{ color: "var(--ds-on-surface-variant)" }}
            >
              {description}
            </Typography.Paragraph>
          ) : null}
        </div>
      </div>
      {extra ? <div className="shrink-0">{extra}</div> : null}
    </div>
  );
}
