"use client";

import { Checkbox, CheckboxIndicator } from "@ui-sdk/react/checkbox";
import { Field, FieldDescription, FieldError, FieldLabel } from "@ui-sdk/react/field";
import { Input } from "@ui-sdk/react/input";
import {
  PasswordInput,
  PasswordInputControl,
  PasswordInputToggle,
} from "@ui-sdk/react/password-input";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectItemIndicator,
  type SelectProps,
  SelectTrigger,
  SelectValue,
} from "@ui-sdk/react/select";
import { Switch, SwitchThumb } from "@ui-sdk/react/switch";
import { Textarea } from "@ui-sdk/react/textarea";
import type { ComponentProps, ReactNode } from "react";

// Labelled fields for forms that don't use Ant Design's Form. Inside a Form.Item,
// use the bare controls in form-controls.tsx instead: the item draws the label.

type FieldText = {
  label: string;
  hint?: ReactNode;
  /** A message from your code or the server. Without it, the browser's own check shows after a submit. */
  error?: ReactNode;
};

function FieldFoot({ hint, error }: Pick<FieldText, "hint" | "error">) {
  return (
    <>
      {hint && <FieldDescription>{hint}</FieldDescription>}
      {error ? <FieldError match>{error}</FieldError> : <FieldError />}
    </>
  );
}

export type TextFieldProps = FieldText & Omit<ComponentProps<typeof Input>, "children">;

export function TextField({ label, hint, error, ...inputProps }: TextFieldProps) {
  return (
    <Field invalid={error ? true : undefined}>
      <FieldLabel>{label}</FieldLabel>
      <Input {...inputProps} />
      <FieldFoot hint={hint} error={error} />
    </Field>
  );
}

export type TextareaFieldProps = FieldText & Omit<ComponentProps<typeof Textarea>, "children">;

export function TextareaField({ label, hint, error, ...textareaProps }: TextareaFieldProps) {
  return (
    <Field invalid={error ? true : undefined}>
      <FieldLabel>{label}</FieldLabel>
      <Textarea {...textareaProps} />
      <FieldFoot hint={hint} error={error} />
    </Field>
  );
}

export type PasswordFieldProps = FieldText &
  Omit<ComponentProps<typeof PasswordInput>, "children"> & {
    placeholder?: string;
    autoFocus?: boolean;
  };

export function PasswordField({
  label,
  hint,
  error,
  placeholder,
  autoFocus,
  ...passwordProps
}: PasswordFieldProps) {
  return (
    <Field invalid={error ? true : undefined}>
      <FieldLabel>{label}</FieldLabel>
      <PasswordInput {...passwordProps}>
        <PasswordInputControl placeholder={placeholder} autoFocus={autoFocus} />
        <PasswordInputToggle aria-label={`Show ${label.toLowerCase()}`} />
      </PasswordInput>
      <FieldFoot hint={hint} error={error} />
    </Field>
  );
}

export type SelectOption = { value: string; label: string; disabled?: boolean };

type SingleSelectProps = SelectProps<string, false>;
type SingleValueChange = Extract<
  NonNullable<SingleSelectProps["onValueChange"]>,
  (value: string | null, ...rest: never[]) => void
>;

export type SelectFieldProps = FieldText &
  Omit<SingleSelectProps, "items" | "children" | "multiple" | "value" | "defaultValue" | "onValueChange"> & {
    options: SelectOption[];
    value?: string | null;
    defaultValue?: string | null;
    onValueChange?: SingleValueChange;
  };

export function SelectField({ label, hint, error, options, ...selectProps }: SelectFieldProps) {
  return (
    <Field invalid={error ? true : undefined}>
      <FieldLabel>{label}</FieldLabel>
      <Select items={options} {...selectProps}>
        <SelectTrigger>
          <SelectValue />
        </SelectTrigger>
        <SelectContent>
          {options.map((option) => (
            <SelectItem key={option.value} value={option.value} disabled={option.disabled}>
              {option.label}
              <SelectItemIndicator />
            </SelectItem>
          ))}
        </SelectContent>
      </Select>
      <FieldFoot hint={hint} error={error} />
    </Field>
  );
}

export type CheckboxFieldProps = { label: string } & Omit<ComponentProps<typeof Checkbox>, "children">;

export function CheckboxField({ label, ...checkboxProps }: CheckboxFieldProps) {
  return (
    <label className="ui-choice">
      <Checkbox {...checkboxProps}>
        <CheckboxIndicator />
      </Checkbox>
      {label}
    </label>
  );
}

export type SwitchFieldProps = { label: string } & Omit<ComponentProps<typeof Switch>, "children">;

export function SwitchField({ label, ...switchProps }: SwitchFieldProps) {
  return (
    <label className="ui-choice">
      <Switch {...switchProps}>
        <SwitchThumb />
      </Switch>
      {label}
    </label>
  );
}
