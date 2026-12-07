"use client";

import { CopyOutlined } from "@ant-design/icons";
import { toast } from "@ui-sdk/react/toast";
import { Button, type ButtonProps } from "./button";

export type CopyButtonProps = Omit<ButtonProps, "onClick" | "children"> & {
  /** What goes on the clipboard. */
  text: string;
  /** The button's words, e.g. "Copy all". Leave out for an icon button named by `label`. */
  children?: string;
  /** Names an icon-only button, e.g. "Copy Abel's password". */
  label?: string;
  /** The toast after copying. */
  done?: string;
};

/** Copies text and says so with a toast; says so too if the browser refuses. */
export function CopyButton({ text, children, label, done = "Copied", size = "sm", ...props }: CopyButtonProps) {
  return (
    <Button
      size={size}
      aria-label={children ? undefined : (label ?? "Copy")}
      {...props}
      onClick={async () => {
        try {
          await navigator.clipboard.writeText(text);
          toast.success(done);
        } catch {
          toast.error("Couldn't copy. Select the text and copy it yourself.");
        }
      }}
    >
      <CopyOutlined aria-hidden="true" />
      {children}
    </Button>
  );
}
