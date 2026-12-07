"use client";

import { Dialog } from "@base-ui/react/dialog";
import { X } from "lucide-react";

import { Button } from "@/components/ui/button";
import { GoogleSignInButton } from "@/features/auth/components/google-sign-in-button";

type AuthenticationDialogProps = {
  open: boolean;
  onOpenChangeAction: (open: boolean) => void;
  callbackURL: string;
  errorCallbackURL: string;
  errorMessage?: string | null;
  signInEnabled?: boolean;
  purpose?: "journal" | "conversations";
};

export function AuthenticationDialog({
  open,
  onOpenChangeAction,
  callbackURL,
  errorCallbackURL,
  errorMessage = null,
  signInEnabled = true,
  purpose = "journal",
}: AuthenticationDialogProps) {
  const isConversationSave = purpose === "conversations";
  const eyebrow = isConversationSave
    ? "Keep your conversations"
    : signInEnabled
      ? "One last step"
      : "Guest journal";
  const title = isConversationSave
    ? "Sign in to save your conversations"
    : signInEnabled
      ? "Sign in to save your journal"
      : "Your journal is still a guest draft";
  const description = isConversationSave
    ? "Continue with Google to move your guest conversations to your account and keep them available after signing in."
    : signInEnabled
      ? "Your answers are still here. Continue with Google to keep this journal with your account."
      : "Your answers and review edits are still here. Securely moving this journal to a Google account is not available yet, so signing in from this screen is temporarily disabled.";
  const footer = isConversationSave
    ? "You can close this window and continue chatting as a guest."
    : signInEnabled
      ? "You can close this window and keep editing before trying again."
      : "Close this window to keep editing your guest draft.";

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
              {eyebrow}
            </p>
            <Dialog.Title className="mt-2 text-xl font-semibold tracking-tight">
              {title}
            </Dialog.Title>
            <Dialog.Description className="mt-2 text-sm leading-6 text-muted-foreground">
              {description}
            </Dialog.Description>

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
              {footer}
            </p>
          </Dialog.Popup>
        </Dialog.Viewport>
      </Dialog.Portal>
    </Dialog.Root>
  );
}
