import { useId, type ReactNode } from "react";

export type PanelProps = {
  /** The panel's h2. Without it the panel is a plain white box. */
  title?: ReactNode;
  /** A line under the title. */
  description?: ReactNode;
  /** Decorative icon before the title; hidden from screen readers. */
  icon?: ReactNode;
  /** Buttons or links at the top right. */
  actions?: ReactNode;
  /** Drops the body padding, for a table that should run edge to edge. */
  flush?: boolean;
  className?: string;
  children?: ReactNode;
};

/** A white, bordered section of a page (replaces Ant Design's Card). With a title it is a named region. */
export function Panel({ title, description, icon, actions, flush = false, className, children }: PanelProps) {
  const titleId = useId();
  const classes = ["ui-panel", className].filter(Boolean).join(" ");
  return (
    <section className={classes} aria-labelledby={title ? titleId : undefined} data-flush={flush ? "" : undefined}>
      {(title || actions) && (
        <header className="ui-panel-head">
          <div className="ui-panel-heading">
            {title && (
              <h2 id={titleId} className="ui-panel-title">
                {icon && (
                  <span className="ui-panel-icon" aria-hidden="true">
                    {icon}
                  </span>
                )}
                {title}
              </h2>
            )}
            {description && <p className="ui-panel-note">{description}</p>}
          </div>
          {actions && <div className="ui-panel-actions">{actions}</div>}
        </header>
      )}
      <div className="ui-panel-body">{children}</div>
    </section>
  );
}
