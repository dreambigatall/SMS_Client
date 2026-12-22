"use client";

import {
  Dialog,
  DialogBackdrop,
  DialogClose,
  DialogContent,
  DialogDescription,
  DialogTitle,
} from "@ui-sdk/react/dialog";
import type { ReactNode } from "react";

export type ModalProps = {
  open: boolean;
  /** Called with false when the person closes it (Escape, the close button, a press outside). */
  onOpenChange: (open: boolean) => void;
  title: ReactNode;
  description?: ReactNode;
  /** Buttons along the bottom, e.g. Cancel and Save. Leave out when the body has its own form buttons. */
  footer?: ReactNode;
  /** sm 26rem, md 34rem (default), lg 48rem. */
  size?: "sm" | "md" | "lg";
  /** "side" fills the right edge from top to bottom, for reading through something long. */
  placement?: "center" | "side";
  children?: ReactNode;
};

/**
 * A dialog with a title, a close button, a body and an optional footer (replaces antd Modal).
 * Its content leaves the page when it closes, so a form inside starts fresh each time:
 * put the form in its own component, with its own Form.useForm().
 */
export function Modal({ open, onOpenChange, title, description, footer, size = "md", placement = "center", children }: ModalProps) {
  return (
    <Dialog open={open} onOpenChange={(next) => onOpenChange(next)}>
      <DialogBackdrop />
      <DialogContent className="ui-modal" data-size={size} data-placement={placement}>
        <header className="ui-modal-head">
          <DialogTitle>{title}</DialogTitle>
          <DialogClose className="ui-modal-close" aria-label="Close" />
        </header>
        {description ? <DialogDescription className="ui-modal-note">{description}</DialogDescription> : null}
        <div className="ui-modal-body">{children}</div>
        {footer ? <footer className="ui-modal-foot">{footer}</footer> : null}
      </DialogContent>
    </Dialog>
  );
}
