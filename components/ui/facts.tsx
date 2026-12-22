import type { ReactNode } from "react";

export type Fact = { label: string; value: ReactNode };

/** Label and value rows: a file's name and size, who made something. Values wrap; long keys break. */
export function Facts({ items }: { items: Fact[] }) {
  return (
    <dl className="ui-facts">
      {items.map((item) => (
        <div key={item.label} className="ui-fact">
          <dt>{item.label}</dt>
          <dd>{item.value}</dd>
        </div>
      ))}
    </dl>
  );
}
