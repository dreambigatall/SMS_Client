"use client";

import {
  Button,
  Popover,
  PopoverContent,
  PopoverTitle,
  PopoverTrigger,
  TextField,
} from "@/components/ui";
import { useState, type ReactNode } from "react";

type Props = {
  /** The button's text, and its full name for screen readers. */
  trigger: string;
  triggerLabel: string;
  quiet?: boolean;
  title: string;
  note?: ReactNode;
  reasonLabel: string;
  initialMinutes: number;
  initialReason?: string;
  max: number;
  submitLabel: string;
  pending: boolean;
  /** Resolves true once saved, which closes the popover. */
  onSubmit: (minutes: number, reason: string) => Promise<boolean>;
  onRemove?: () => Promise<boolean>;
};

/** A small form beside its button: how many extra minutes, and why. */
export function ExtraMinutesPopover({ trigger, triggerLabel, quiet, title, ...form }: Props) {
  const [open, setOpen] = useState(false);
  return (
    <Popover open={open} onOpenChange={(next) => setOpen(next)}>
      <PopoverTrigger
        data-size="sm"
        data-variant={quiet ? "quiet" : undefined}
        aria-label={triggerLabel}
      >
        {trigger}
      </PopoverTrigger>
      <PopoverContent className="ox-popover">
        <PopoverTitle>{title}</PopoverTitle>
        <MinutesForm {...form} onDone={() => setOpen(false)} />
      </PopoverContent>
    </Popover>
  );
}

function MinutesForm({
  note,
  reasonLabel,
  initialMinutes,
  initialReason = "",
  max,
  submitLabel,
  pending,
  onSubmit,
  onRemove,
  onDone,
}: Omit<Props, "trigger" | "triggerLabel" | "quiet" | "title"> & { onDone: () => void }) {
  const [minutes, setMinutes] = useState(String(initialMinutes));
  const [reason, setReason] = useState(initialReason);
  const amount = Number(minutes);
  const valid = Number.isInteger(amount) && amount >= 1 && amount <= max;

  return (
    <form
      className="ox-stack"
      onSubmit={async (e) => {
        e.preventDefault();
        if (valid && (await onSubmit(amount, reason.trim()))) onDone();
      }}
    >
      <TextField
        label="Extra minutes"
        inputMode="numeric"
        value={minutes}
        onValueChange={(next) => setMinutes(next.replace(/\D/g, ""))}
        error={minutes && !valid ? `Enter 1 to ${max} minutes` : undefined}
      />
      <TextField label={reasonLabel} maxLength={255} value={reason} onValueChange={setReason} />
      {note ? <p className="ox-hint">{note}</p> : null}
      <div className="ox-badges">
        <Button type="submit" variant="primary" size="sm" disabled={pending || !valid}>
          {pending ? "Saving…" : submitLabel}
        </Button>
        {onRemove ? (
          <Button
            type="button"
            variant="quiet"
            size="sm"
            className="ui-danger-text"
            disabled={pending}
            onClick={async () => {
              if (await onRemove()) onDone();
            }}
          >
            Remove
          </Button>
        ) : null}
      </div>
    </form>
  );
}
