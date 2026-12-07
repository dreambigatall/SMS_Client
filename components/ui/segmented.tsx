"use client";

import {
  SegmentedControl,
  SegmentedControlIndicator,
  SegmentedControlItem,
} from "@ui-sdk/react/segmented-control";
import type { ReactNode } from "react";

export type SegmentedOption<V extends string> = { value: V; label: ReactNode };

export type SegmentedProps<V extends string> = {
  /** Names the group for screen readers, e.g. "Show". */
  label: string;
  options: SegmentedOption<V>[];
  value: V;
  onValueChange: (value: V) => void;
};

/** Two to five choices side by side, one picked: a view filter such as All / Unread. */
export function Segmented<V extends string>({ label, options, value, onValueChange }: SegmentedProps<V>) {
  return (
    <SegmentedControl<V>
      aria-label={label}
      value={value}
      onValueChange={(next) => {
        if (next !== null) onValueChange(next);
      }}
    >
      <SegmentedControlIndicator />
      {options.map((option) => (
        <SegmentedControlItem key={option.value} value={option.value}>
          {option.label}
        </SegmentedControlItem>
      ))}
    </SegmentedControl>
  );
}
