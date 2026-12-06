import Link from "next/link";

import { Button } from "@/components/ui/button";
import { GoogleSignInButton } from "@/features/auth/components/google-sign-in-button";

type LoginCardProps = {
  initialError?: string | null;
  hasGuestJournal?: boolean;
};

export function LoginCard({
  initialError = null,
  hasGuestJournal = false,
}: LoginCardProps) {
  return (
    <section
      aria-labelledby="login-heading"
      className="relative w-full max-w-md rounded-2xl border bg-card/95 p-6 shadow-sm backdrop-blur sm:p-8"
    >
      <div className="mb-7 text-center">
        <div className="mx-auto mb-4 flex size-11 items-center justify-center rounded-xl bg-primary text-primary-foreground shadow-sm">
          <span className="text-lg font-semibold" aria-hidden="true">
            S
          </span>
        </div>
        <p className="mb-2 text-xs font-semibold uppercase tracking-[0.18em] text-primary">
          Serenity
        </p>
        <h1
          id="login-heading"
          className="text-2xl font-semibold tracking-tight"
        >
          {hasGuestJournal
            ? "Your guest journal is still active"
            : "Welcome to your journal"}
        </h1>
        <p className="mx-auto mt-3 max-w-sm text-sm leading-6 text-muted-foreground">
          {hasGuestJournal
            ? "Return to your journal to keep editing. Google sign-in is temporarily disabled here until your guest journal can be moved securely to an account."
            : "Sign in to revisit saved journals across your devices, or continue journaling without an account."}
        </p>
      </div>

      {hasGuestJournal ? (
        <Button type="button" className="w-full" disabled>
          Account saving coming soon
        </Button>
      ) : (
        <GoogleSignInButton
          callbackURL="/journal"
          errorCallbackURL="/login"
          initialError={initialError}
        />
      )}

      <Link
        href="/journal"
        className="mx-auto mt-1 flex w-fit rounded-md px-3 py-2 text-sm font-medium text-primary underline-offset-4 outline-none hover:underline focus-visible:ring-2 focus-visible:ring-ring"
      >
        {hasGuestJournal
          ? "Return to your journal"
          : "Continue without signing in"}
      </Link>

      <p className="mt-3 text-center text-[11px] leading-5 text-muted-foreground">
        Google is used only to confirm your identity. Your journal remains part
        of Serenity.
      </p>
    </section>
  );
}
