"use client";

import { LoaderCircle } from "lucide-react";
import { useRef, useState } from "react";

import { Button } from "@/components/ui/button";
import { authClient } from "@/features/auth/client/auth-client";

const DEFAULT_SIGN_IN_ERROR =
  "We couldn't start Google sign-in. Please check your connection and try again.";

function GoogleIcon() {
  return (
    <svg aria-hidden="true" viewBox="0 0 24 24" className="size-4">
      <path
        fill="#4285F4"
        d="M21.6 12.23c0-.71-.06-1.4-.18-2.07H12v3.92h5.38a4.6 4.6 0 0 1-2 3.02v2.54h3.24c1.9-1.75 2.98-4.33 2.98-7.41Z"
      />
      <path
        fill="#34A853"
        d="M12 22c2.7 0 4.97-.9 6.62-2.43l-3.24-2.54c-.9.6-2.05.96-3.38.96-2.6 0-4.8-1.76-5.6-4.12H3.06v2.62A10 10 0 0 0 12 22Z"
      />
      <path
        fill="#FBBC05"
        d="M6.4 13.87A6.01 6.01 0 0 1 6.08 12c0-.65.11-1.28.32-1.87V7.51H3.06A10 10 0 0 0 2 12c0 1.61.38 3.14 1.06 4.49l3.34-2.62Z"
      />
      <path
        fill="#EA4335"
        d="M12 6.01c1.47 0 2.8.51 3.84 1.5l2.87-2.88A9.65 9.65 0 0 0 12 2a10 10 0 0 0-8.94 5.51l3.34 2.62C7.2 7.77 9.4 6.01 12 6.01Z"
      />
    </svg>
  );
}

type GoogleSignInButtonProps = {
  callbackURL: string;
  errorCallbackURL: string;
  initialError?: string | null;
};

export function GoogleSignInButton({
  callbackURL,
  errorCallbackURL,
  initialError = null,
}: GoogleSignInButtonProps) {
  const requestInProgress = useRef(false);
  const [isSigningIn, setIsSigningIn] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(initialError);

  const handleGoogleSignIn = async () => {
    if (requestInProgress.current) return;

    requestInProgress.current = true;
    setIsSigningIn(true);
    setErrorMessage(null);

    try {
      const result = await authClient.signIn.social({
        provider: "google",
        callbackURL,
        errorCallbackURL,
      });

      if (result.error) {
        throw new Error(result.error.message || DEFAULT_SIGN_IN_ERROR);
      }
    } catch (error) {
      requestInProgress.current = false;
      setIsSigningIn(false);
      setErrorMessage(
        error instanceof Error && error.message
          ? error.message
          : DEFAULT_SIGN_IN_ERROR,
      );
    }
  };

  return (
    <div>
      <Button
        type="button"
        variant="outline"
        size="lg"
        className="h-11 w-full gap-3 bg-background text-sm"
        disabled={isSigningIn}
        aria-describedby={errorMessage ? "google-sign-in-error" : undefined}
        onClick={() => void handleGoogleSignIn()}
      >
        {isSigningIn ? (
          <LoaderCircle className="animate-spin" aria-hidden="true" />
        ) : (
          <GoogleIcon />
        )}
        {isSigningIn ? "Opening Google…" : "Continue with Google"}
      </Button>

      <div className="mt-4 min-h-10" aria-live="polite">
        {isSigningIn && !errorMessage ? (
          <p
            className="text-center text-xs text-muted-foreground"
            role="status"
          >
            Taking you to Google securely…
          </p>
        ) : errorMessage ? (
          <p
            id="google-sign-in-error"
            className="rounded-lg bg-destructive/10 px-3 py-2 text-center text-xs leading-5 text-destructive"
            role="alert"
          >
            {errorMessage}
          </p>
        ) : null}
      </div>
    </div>
  );
}
