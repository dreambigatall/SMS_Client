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

export type ConfirmQuestion = ConfirmOptions & {
  /** Colours the agreeing button red, for deleting or other changes that can't be undone. */
  danger?: boolean;
};

/** `if (await confirm({ title: "Delete Grade 7 B?", confirmLabel: "Delete", danger: true })) …` */
export const confirm = createConfirm<ConfirmQuestion>();

/** Render once near the root: shows every toast() and confirm(). */
export function AppOverlays() {
  return (
    <>
      <OverlayHost />
      <AlertDialog controller={confirm.controller}>
        <AlertDialogBackdrop />
        <AlertDialogContent<ConfirmQuestion> className="ui-confirm">
          {(state) => (
            <>
              <AlertDialogTitle>{state.payload?.title}</AlertDialogTitle>
              {state.payload?.description && (
                <AlertDialogDescription>{state.payload.description}</AlertDialogDescription>
              )}
              <div className="ui-confirm-actions">
                <AlertDialogClose>{state.payload?.cancelLabel ?? "Cancel"}</AlertDialogClose>
                <AlertDialogClose
                  value="confirm"
                  data-variant={state.payload?.danger ? "destructive" : "solid"}
                >
                  {state.payload?.confirmLabel ?? "OK"}
                </AlertDialogClose>
              </div>
            </>
          )}
        </AlertDialogContent>
      </AlertDialog>
    </>
  );
}
