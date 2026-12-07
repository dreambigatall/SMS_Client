import { ArrowLeftOutlined } from "@ant-design/icons";
import Link from "next/link";
import type { ReactNode } from "react";

export type PageHeaderProps = {
  title: ReactNode;
  /** One or two sentences under the title. */
  description?: ReactNode;
  /** A small icon in a tinted tile before the title. Decorative: hidden from screen readers. */
  icon?: ReactNode;
  /** Buttons at the top right; they move under the title on a phone. */
  actions?: ReactNode;
  /** Shows a round back link before the title. */
  backHref?: string;
  /** The back link's name for screen readers. */
  backLabel?: string;
};

/** The top of every signed-in page: the page's one h1, what it is for, and its main actions. */
export function PageHeader({ title, description, icon, actions, backHref, backLabel = "Back" }: PageHeaderProps) {
  return (
    <header className="ui-page-header">
      <div className="ui-page-header-main">
        {backHref && (
          <Link href={backHref} className="ui-page-back" aria-label={backLabel}>
            <ArrowLeftOutlined aria-hidden="true" />
          </Link>
        )}
        {icon && (
          <span className="ui-page-icon" aria-hidden="true">
            {icon}
          </span>
        )}
        <div className="ui-page-heading">
          <h1 className="ui-page-title">{title}</h1>
          {description && <p className="ui-page-note">{description}</p>}
        </div>
      </div>
      {actions && <div className="ui-page-actions">{actions}</div>}
    </header>
  );
}
