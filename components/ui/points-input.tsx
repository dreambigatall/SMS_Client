"use client";

import { Input } from "@ui-sdk/react/input";
import { useState } from "react";

export type PointsInputProps = {
  /** Names the box, e.g. "Points for question 3". */
  label: string;
  value: number | null;
  onValueChange: (value: number | null) => void;
  min?: number;
  max?: number;
  /** Words after the box, e.g. "points" or "/ 5". */
  suffix?: string;
};

/**
 * A mark: up to two decimals, typed with a point or a comma. Unlike FormNumberInput it
 * doesn't round to a step (1.25 stays 1.25); the arrow keys move by a half.
 */
export function PointsInput({ label, value, onValueChange, min = 0, max = 1000, suffix }: PointsInputProps) {
  // What is being typed ("1." on the way to "1.5"); null while the box isn't being edited.
  const [text, setText] = useState<string | null>(null);
  const clamp = (n: number) => Math.min(max, Math.max(min, Math.round(n * 100) / 100));

  return (
    <span className="ui-points">
      <Input
        aria-label={label}
        inputMode="decimal"
        autoComplete="off"
        value={text ?? (value === null ? "" : String(value))}
        onValueChange={(next) => {
          const typed = next.replace(",", ".");
          if (!/^\d*\.?\d{0,2}$/.test(typed)) return;
          setText(typed);
          onValueChange(typed === "" || typed === "." ? null : Number(typed));
        }}
        onKeyDown={(event) => {
          const step = event.key === "ArrowUp" ? 0.5 : event.key === "ArrowDown" ? -0.5 : 0;
          if (!step) return;
          event.preventDefault();
          setText(null);
          onValueChange(clamp((value ?? 0) + step));
        }}
        onBlur={() => {
          setText(null);
          if (value !== null && clamp(value) !== value) onValueChange(clamp(value));
        }}
      />
      {suffix ? <span className="ui-points-suffix">{suffix}</span> : null}
    </span>
  );
}
