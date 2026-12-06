"use client";

import { Button as UiButton } from "@ui-sdk/react/button";
import type { ComponentProps } from "react";

export type ButtonVariant = "primary" | "secondary" | "quiet" | "danger";
export type ButtonSize = "sm" | "md" | "lg";

const VARIANT_ATTRIBUTE: Record<ButtonVariant, string | undefined> = {
  primary: "solid",
  secondary: undefined,
  quiet: "quiet",
  danger: "destructive",
};

export type ButtonProps = ComponentProps<typeof UiButton> & {
  variant?: ButtonVariant;
  size?: ButtonSize;
};

export function Button({ variant = "secondary", size = "md", ...props }: ButtonProps) {
  return (
    <UiButton
      data-variant={VARIANT_ATTRIBUTE[variant]}
      data-size={size === "md" ? undefined : size}
      {...props}
    />
  );
}
