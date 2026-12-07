import Link from "next/link";
import type { ReactNode } from "react";

export type QuickLink = {
  href: string;
  label: string;
  description?: ReactNode;
  /** Decorative; hidden from screen readers. */
  icon?: ReactNode;
  /** A short count or word after the label, e.g. a Badge with "3 new". */
  badge?: ReactNode;
};

/** A list of links to other pages, each with an icon and a line saying what is there. */
export function QuickLinks({ links, label }: { links: QuickLink[]; label?: string }) {
  return (
    <ul className="ui-quick-links" aria-label={label}>
      {links.map((link) => (
        <li key={`${link.href}-${link.label}`}>
          <Link href={link.href} className="ui-quick-link">
            {link.icon && (
              <span className="ui-quick-link-icon" aria-hidden="true">
                {link.icon}
              </span>
            )}
            <span className="ui-quick-link-text">
              <span className="ui-quick-link-label">
                {link.label}
                {link.badge}
              </span>
              {link.description && <span className="ui-quick-link-note">{link.description}</span>}
            </span>
          </Link>
        </li>
      ))}
    </ul>
  );
}
