"use client";

import { DatePicker, DatePickerContent, DatePickerInput, DatePickerTrigger } from "@ui-sdk/react/date-picker";
import { useId, useState } from "react";

/** ISO dates, e.g. ["2026-12-01", "2026-12-07"]. */
export type DateRange = [string, string];

export type DateRangeFieldProps = {
  label: string;
  value: DateRange | null;
  onValueChange: (value: DateRange) => void;
  fromLabel?: string;
  toLabel?: string;
};

/** A labelled pair of dates with a calendar. Changes once both ends are set. */
export function DateRangeField({ label, value, onValueChange, fromLabel = "From", toLabel = "To" }: DateRangeFieldProps) {
  const labelId = useId();
  const [row, setRow] = useState<HTMLElement | null>(null);
  return (
    <div className="ui-date-range" role="group" aria-labelledby={labelId}>
      <span id={labelId} className="ui-date-range-label">
        {label}
      </span>
      <DatePicker
        mode="range"
        value={value}
        onValueChange={(next) => {
          if (Array.isArray(next) && next[0] && next[1]) onValueChange([next[0], next[1]]);
        }}
      >
        <div className="ui-date-range-row" ref={setRow}>
          <DatePickerInput aria-label={fromLabel} />
          <span aria-hidden="true">–</span>
          <DatePickerInput end aria-label={toLabel} />
          <DatePickerTrigger aria-label={`Choose ${label.toLowerCase()}`} />
        </div>
        <DatePickerContent anchor={row} />
      </DatePicker>
    </div>
  );
}
