"use client";

import { LoaderCircle, LogOut } from "lucide-react";
import { useRouter } from "next/navigation";
import { useRef, useState } from "react";

import { Button } from "@/components/ui/button";
import { authClient } from "@/features/auth/client/auth-client";

const DEFAULT_SIGN_OUT_ERROR =
  "We couldn't sign you out. Please check your connection and try again.";

export function LogoutButton() {
  const router = useRouter();
  const { data: session, isPending: isSessionPending } =
    authClient.useSession();
  const requestInProgress = useRef(false);
  const [isSigningOut, setIsSigningOut] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  const handleSignOut = async () => {
    if (requestInProgress.current) return;

    requestInProgress.current = true;
    setIsSigningOut(true);
    setErrorMessage(null);

    try {
      const result = await authClient.signOut();

      if (result.error) {
        throw new Error(result.error.message || DEFAULT_SIGN_OUT_ERROR);
      }

      router.replace("/login");
      router.refresh();
    } catch (error) {
      requestInProgress.current = false;
      setIsSigningOut(false);
      setErrorMessage(
        error instanceof Error && error.message
          ? error.message
          : DEFAULT_SIGN_OUT_ERROR,
      );
    }
  };

  if (isSessionPending) {
    return (
      <span
        className="size-7 animate-pulse rounded-md bg-muted"
        role="status"
        aria-label="Checking sign-in status"
      />
    );
  }

  if (!session || session.user.isAnonymous !== false) return null;

  return (
    <div className="relative">
      <Button
        type="button"
        variant="ghost"
        size="sm"
        className="gap-1.5"
        disabled={isSigningOut}
        aria-label={isSigningOut ? "Signing out" : "Sign out"}
        aria-describedby={errorMessage ? "sign-out-error" : undefined}
        onClick={() => void handleSignOut()}
      >
        {isSigningOut ? (
          <LoaderCircle className="animate-spin" aria-hidden="true" />
        ) : (
          <LogOut aria-hidden="true" />
        )}
        <span className="hidden sm:inline">
          {isSigningOut ? "Signing out…" : "Sign out"}
        </span>
      </Button>

      {errorMessage && (
        <p
          id="sign-out-error"
          className="absolute right-0 top-full z-20 mt-2 w-64 rounded-lg border bg-card px-3 py-2 text-xs leading-5 text-destructive shadow-md"
          role="alert"
        >
          {errorMessage}
        </p>
      )}
    </div>
  );
}
