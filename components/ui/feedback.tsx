import type { HTMLAttributes } from "react";

export type Tone = "neutral" | "info" | "success" | "warning" | "danger";

export type BadgeProps = HTMLAttributes<HTMLSpanElement> & { tone?: Tone };

/** A short label in a pill. */
export function Badge({ tone = "neutral", className, ...props }: BadgeProps) {
  return <span className={className ? `ui-badge ${className}` : "ui-badge"} data-tone={tone} {...props} />;
}

export type NoticeProps = HTMLAttributes<HTMLDivElement> & { tone?: Exclude<Tone, "neutral"> };

/** A message box. Danger notices use role="alert" so screen readers announce them at once. */
export function Notice({ tone = "info", className, ...props }: NoticeProps) {
  return (
    <div
      className={className ? `ui-notice ${className}` : "ui-notice"}
      data-tone={tone}
      role={tone === "danger" ? "alert" : "status"}
      {...props}
    />
  );
}
