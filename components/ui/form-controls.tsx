"use client";

import { Checkbox, CheckboxIndicator } from "@ui-sdk/react/checkbox";
import { Input } from "@ui-sdk/react/input";
import {
  PasswordInput,
  PasswordInputControl,
  PasswordInputToggle,
} from "@ui-sdk/react/password-input";
import {
  NumberInput,
  NumberInputControl,
  NumberInputDecrement,
  NumberInputGroup,
  NumberInputIncrement,
} from "@ui-sdk/react/number-input";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectItemIndicator,
  SelectTrigger,
  SelectValue,
} from "@ui-sdk/react/select";
import { Switch, SwitchThumb } from "@ui-sdk/react/switch";
import { Textarea } from "@ui-sdk/react/textarea";
import type { ComponentProps, ReactNode } from "react";
import type { SelectOption } from "./fields";

// Bare ui-sdk controls that plug into Ant Design's <Form.Item>. The item draws the
// label and error and passes id, value, onChange and aria-invalid/-describedby/
// -required; these hand onChange the plain value, which Form.Item stores as is.

type ItemAria = {
  id?: string;
  "aria-invalid"?: boolean | "true" | "false";
  "aria-describedby"?: string;
  "aria-required"?: boolean | "true" | "false";
};

type Controlled<V> = { value?: V; onChange?: (value: V) => void };

export type FormInputProps = Controlled<string> &
  Omit<ComponentProps<typeof Input>, "value" | "defaultValue" | "onChange" | "onValueChange" | "children">;

export function FormInput({ value, onChange, ...props }: FormInputProps) {
  return <Input value={value ?? ""} onValueChange={(next) => onChange?.(next)} {...props} />;
}

export type FormPasswordProps = Controlled<string> &
  ItemAria & {
    /** Names the show/hide button, e.g. "Show new password". */
    toggleLabel?: string;
    autoComplete?: "current-password" | "new-password" | "off";
    placeholder?: string;
    disabled?: boolean;
    name?: string;
  };

/** A password box with a show/hide button, for <Form.Item>. */
export function FormPassword({
  value,
  onChange,
  toggleLabel = "Show password",
  autoComplete,
  placeholder,
  disabled,
  name,
  id,
  ...aria
}: FormPasswordProps) {
  return (
    <PasswordInput
      value={value ?? ""}
      onValueChange={(next: string) => onChange?.(next)}
      autoComplete={autoComplete}
      disabled={disabled}
      name={name}
      className="ui-fill"
    >
      <PasswordInputControl id={id} placeholder={placeholder} {...aria} />
      <PasswordInputToggle aria-label={toggleLabel} />
    </PasswordInput>
  );
}

export type FormTextareaProps = Controlled<string> &
  Omit<ComponentProps<typeof Textarea>, "value" | "defaultValue" | "onChange" | "onValueChange" | "children">;

export function FormTextarea({ value, onChange, ...props }: FormTextareaProps) {
  return <Textarea value={value ?? ""} onValueChange={(next) => onChange?.(next)} {...props} />;
}

export type FormSelectProps = Controlled<string | null> &
  ItemAria & {
    options: SelectOption[];
    placeholder?: string;
    disabled?: boolean;
    name?: string;
  };

export function FormSelect({
  value,
  onChange,
  options,
  placeholder,
  disabled,
  name,
  id,
  ...aria
}: FormSelectProps) {
  return (
    <Select
      items={options}
      value={value ?? null}
      onValueChange={(next: string | null) => onChange?.(next)}
      placeholder={placeholder}
      disabled={disabled}
      name={name}
    >
      <SelectTrigger id={id} className="ui-fill" {...aria}>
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
  );
}

export type FormNumberInputProps = Controlled<number | null> &
  ItemAria & {
    min?: number;
    max?: number;
    step?: number;
    disabled?: boolean;
    placeholder?: string;
    name?: string;
  };

export function FormNumberInput({
  value,
  onChange,
  min,
  max,
  step,
  disabled,
  placeholder,
  name,
  id,
  ...aria
}: FormNumberInputProps) {
  return (
    <NumberInput
      value={value ?? null}
      onValueChange={(next: number | null) => onChange?.(next)}
      min={min}
      max={max}
      step={step}
      disabled={disabled}
      name={name}
    >
      <NumberInputGroup className="ui-fill">
        <NumberInputDecrement />
        <NumberInputControl id={id} placeholder={placeholder} {...aria} />
        <NumberInputIncrement />
      </NumberInputGroup>
    </NumberInput>
  );
}

/** Use with <Form.Item valuePropName="checked">. */
export type FormCheckboxProps = {
  checked?: boolean;
  onChange?: (checked: boolean) => void;
  children: ReactNode;
  disabled?: boolean;
  id?: string;
};

export function FormCheckbox({ checked, onChange, children, disabled, id }: FormCheckboxProps) {
  return (
    <label className="ui-choice">
      <Checkbox
        id={id}
        checked={checked ?? false}
        onCheckedChange={(next) => onChange?.(next === true)}
        disabled={disabled}
      >
        <CheckboxIndicator />
      </Checkbox>
      {children}
    </label>
  );
}

/** Use with <Form.Item valuePropName="checked">. */
export type FormSwitchProps = FormCheckboxProps;

export function FormSwitch({ checked, onChange, children, disabled, id }: FormSwitchProps) {
  return (
    <label className="ui-choice">
      <Switch id={id} checked={checked ?? false} onCheckedChange={(next) => onChange?.(next)} disabled={disabled}>
        <SwitchThumb />
      </Switch>
      {children}
    </label>
  );
}
