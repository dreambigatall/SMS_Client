"use client";

import {
  AlertDialog,
  AlertDialogBackdrop,
  AlertDialogClose,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogTitle,
  createConfirm,
  type ConfirmOptions,
} from "@ui-sdk/react/alert-dialog";
import { OverlayHost } from "@ui-sdk/react/overlays";
import type { ReactNode } from "react";

export type ConfirmQuestion = ConfirmOptions & {
  /** More to read under the description: a list, instructions, a warning. */
  body?: ReactNode;
  /** Colours the agreeing button red, for deleting or other changes that can't be undone. */
  danger?: boolean;
  /**
   * Work to do when the person agrees, before the dialog closes. While its promise runs the
   * button shows `pendingLabel` and the dialog can't be dismissed; if it rejects, the dialog
   * stays open with the error and the button reads "Try again".
   */
  action?: () => unknown;
  /** The agreeing button's text while `action` runs, e.g. "Deleting…". */
  pendingLabel?: string;
};

/**
 * `if (await confirm({ title: "Delete Grade 7 B?", confirmLabel: "Delete", danger: true })) …`
 * or, to keep the dialog open while the work runs:
 * `confirm({ title, confirmLabel: "Delete", danger: true, action: () => remove(row) })`.
 */
export const confirm = createConfirm<ConfirmQuestion>();

function errorText(error: unknown): string | null {
  if (!error) return null;
  return error instanceof Error && error.message ? error.message : "Something went wrong. Try again.";
}

/** Render once near the root: shows every toast() and confirm(). */
export function AppOverlays() {
  return (
    <>
      <OverlayHost />
      <AlertDialog controller={confirm.controller} pendingAnnouncement="Working…">
        <AlertDialogBackdrop />
        <AlertDialogContent<ConfirmQuestion> className="ui-confirm">
          {(state) => {
            const question = state.payload;
            return (
              <>
                <AlertDialogTitle>{question?.title}</AlertDialogTitle>
                {question?.description && <AlertDialogDescription>{question.description}</AlertDialogDescription>}
                {question?.body ? <div className="ui-confirm-body">{question.body}</div> : null}
                <AlertDialogClose
                  value="confirm"
                  data-variant={question?.danger ? "destructive" : "solid"}
                  action={question?.action ? () => question.action?.() : undefined}
                  render={(props, close) => (
                    <>
                      {close.error ? (
                        <p className="ui-confirm-error" role="alert">
                          {errorText(close.error)}
                        </p>
                      ) : null}
                      <div className="ui-confirm-actions">
                        <AlertDialogClose>{question?.cancelLabel ?? "Cancel"}</AlertDialogClose>
                        <button {...props}>
                          {close.pending
                            ? (question?.pendingLabel ?? "Working…")
                            : close.error
                              ? "Try again"
                              : (question?.confirmLabel ?? "OK")}
                        </button>
                      </div>
                    </>
                  )}
                />
              </>
            );
          }}
        </AlertDialogContent>
      </AlertDialog>
    </>
  );
}
