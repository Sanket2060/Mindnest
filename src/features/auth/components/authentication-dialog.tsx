"use client";

import { Dialog } from "@base-ui/react/dialog";
import { TriangleAlert, X } from "lucide-react";

import { Button } from "@/components/ui/button";
import { GoogleSignInButton } from "@/features/auth/components/google-sign-in-button";

type AuthenticationDialogProps = {
  open: boolean;
  onOpenChangeAction: (open: boolean) => void;
  callbackURL: string;
  errorCallbackURL: string;
  errorMessage?: string | null;
  signInEnabled?: boolean;
};

export function AuthenticationDialog({
  open,
  onOpenChangeAction,
  callbackURL,
  errorCallbackURL,
  errorMessage = null,
  signInEnabled = true,
}: AuthenticationDialogProps) {
  return (
    <Dialog.Root open={open} onOpenChange={onOpenChangeAction}>
      <Dialog.Portal>
        <Dialog.Backdrop className="fixed inset-0 z-50 bg-foreground/35 backdrop-blur-[2px]" />
        <Dialog.Viewport className="fixed inset-0 z-50 flex items-center justify-center p-4">
          <Dialog.Popup className="relative w-full max-w-md rounded-2xl border bg-card p-6 shadow-xl outline-none sm:p-7">
            <Dialog.Close
              render={
                <Button
                  type="button"
                  variant="ghost"
                  size="icon"
                  className="absolute right-3 top-3 size-9"
                />
              }
            >
              <X className="size-4" />
              <span className="sr-only">Close sign-in dialog</span>
            </Dialog.Close>

            <p className="text-xs font-semibold uppercase tracking-[0.16em] text-primary">
              {signInEnabled ? "One last step" : "Guest journal"}
            </p>
            <Dialog.Title className="mt-2 text-xl font-semibold tracking-tight">
              {signInEnabled
                ? "Sign in to save your journal"
                : "Your journal is still a guest draft"}
            </Dialog.Title>
            <Dialog.Description className="mt-2 text-sm leading-6 text-muted-foreground">
              {signInEnabled
                ? "Your answers are still here and ready to save."
                : "Your answers and review edits are still here. Securely moving this journal to a Google account is not available yet, so signing in from this screen is temporarily disabled."}
            </Dialog.Description>

            <div className="mt-4 flex gap-3 rounded-xl border border-amber-300 bg-amber-50 p-3 text-amber-950 dark:border-amber-800 dark:bg-amber-950/30 dark:text-amber-100">
              <TriangleAlert
                className="mt-0.5 size-4 shrink-0"
                aria-hidden="true"
              />
              <p className="text-sm leading-5">
                This journal is tied to your guest session. If that session ends
                before you sign in, you may lose access to it.
                {signInEnabled &&
                  " Continue with Google to keep it in your account."}
              </p>
            </div>

            <div className="mt-6">
              {signInEnabled ? (
                <GoogleSignInButton
                  callbackURL={callbackURL}
                  errorCallbackURL={errorCallbackURL}
                  initialError={errorMessage}
                />
              ) : (
                <Button type="button" className="w-full" disabled>
                  Account saving coming soon
                </Button>
              )}
            </div>

            <p className="mt-1 text-center text-[11px] leading-5 text-muted-foreground">
              {signInEnabled
                ? "You can close this window and keep editing before trying again."
                : "Close this window to keep editing your guest draft."}
            </p>
          </Dialog.Popup>
        </Dialog.Viewport>
      </Dialog.Portal>
    </Dialog.Root>
  );
}
