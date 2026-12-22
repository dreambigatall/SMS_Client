"use client";

import { Radio, RadioGroup, RadioIndicator } from "@ui-sdk/react/radio";

export type RadioOption<V extends string> = { value: V; label: string; description?: string };

export type RadioListProps<V extends string> = {
  /** Names the group for screen readers. */
  label: string;
  options: RadioOption<V>[];
  value?: V;
  onChange?: (value: V) => void;
  disabled?: boolean;
  id?: string;
};

/**
 * A few choices, one picked, each on its own card with room for a line of explanation.
 * Takes value/onChange, so it also works inside an Ant Design <Form.Item>.
 */
export function RadioList<V extends string>({ label, options, value, onChange, disabled, id }: RadioListProps<V>) {
  return (
    <RadioGroup<V>
      id={id}
      aria-label={label}
      className="ui-radio-list"
      value={value ?? null}
      onValueChange={(next) => {
        if (next !== null) onChange?.(next);
      }}
      disabled={disabled}
    >
      {options.map((option) => (
        <label key={option.value} className="ui-radio-card">
          <Radio value={option.value}>
            <RadioIndicator />
          </Radio>
          <span className="ui-radio-text">
            <span className="ui-radio-label">{option.label}</span>
            {option.description ? <span className="ui-radio-note">{option.description}</span> : null}
          </span>
        </label>
      ))}
    </RadioGroup>
  );
}
