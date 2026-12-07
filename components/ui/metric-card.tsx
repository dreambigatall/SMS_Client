import Link from "next/link";
import type { ReactNode } from "react";

/** A metric card's fill (set in design/patterns.css from the --fill-* tokens). */
export type MetricTone = "calm" | "blue" | "sky" | "green" | "amber" | "red" | "violet";

export type MetricGridProps = {
  /** Names the list for screen readers, e.g. "Key numbers". */
  label: string;
  children: ReactNode;
  className?: string;
};

/** A row of metric cards that wraps to fit; two to a row on a phone. */
export function MetricGrid({ label, children, className }: MetricGridProps) {
  return (
    <ul className={className ? `ui-metrics ${className}` : "ui-metrics"} aria-label={label}>
      {children}
    </ul>
  );
}

export type MetricCardProps = {
  label: string;
  /** The number. Use "—" (the default) when it isn't known. */
  value?: ReactNode;
  /** A short line under the number. */
  hint?: ReactNode;
  /** Decorative: hidden from screen readers. */
  icon?: ReactNode;
  tone?: MetricTone;
  /** Makes the whole card a link to the page behind the number. */
  href?: string;
  /** Shows a placeholder instead of the number while it loads. */
  loading?: boolean;
};

/** One number with its label, as a soft-filled card. Put it in a MetricGrid. */
export function MetricCard({ label, value, hint, icon, tone = "calm", href, loading = false }: MetricCardProps) {
  const body = (
    <>
      {icon && (
        <span className="ui-metric-icon" aria-hidden="true">
          {icon}
        </span>
      )}
      <span className="ui-metric-label">{label}</span>
      {loading ? (
        <span className="ui-metric-value" data-loading="">
          <span className="sr-only">Loading</span>
        </span>
      ) : (
        <span className="ui-metric-value">{value ?? "—"}</span>
      )}
      {hint && <span className="ui-metric-hint">{hint}</span>}
    </>
  );
  return (
    <li className="ui-metric" data-tone={tone} aria-busy={loading || undefined}>
      {href ? (
        <Link href={href} className="ui-metric-body">
          {body}
        </Link>
      ) : (
        <div className="ui-metric-body">{body}</div>
      )}
    </li>
  );
}
