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
};

export function AuthenticationDialog({
  open,
  onOpenChangeAction,
  callbackURL,
  errorCallbackURL,
  errorMessage = null,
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
              One last step
            </p>
            <Dialog.Title className="mt-2 text-xl font-semibold tracking-tight">
              Sign in to save your journal
            </Dialog.Title>
            <Dialog.Description className="mt-2 text-sm leading-6 text-muted-foreground">
              Your answers are still here. Continue with Google to keep this
              journal with your account.
            </Dialog.Description>

            <div className="mt-6">
              <GoogleSignInButton
                callbackURL={callbackURL}
                errorCallbackURL={errorCallbackURL}
                initialError={errorMessage}
              />
            </div>

            <p className="mt-1 text-center text-[11px] leading-5 text-muted-foreground">
              You can close this window and keep editing before trying again.
            </p>
          </Dialog.Popup>
        </Dialog.Viewport>
      </Dialog.Portal>
    </Dialog.Root>
  );
}
