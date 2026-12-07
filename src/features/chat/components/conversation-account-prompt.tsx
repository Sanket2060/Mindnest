"use client";

import { useMemo, useState } from "react";
import { usePathname, useSearchParams } from "next/navigation";
import { ShieldCheck } from "lucide-react";

import { Button } from "@/components/ui/button";
import { authClient } from "@/features/auth/client/auth-client";
import { AuthenticationDialog } from "@/features/auth/components/authentication-dialog";

type ConversationAccountPromptProps = {
  hasConversations: boolean;
};

function buildReturnURL(
  pathname: string,
  searchParams: URLSearchParams,
  authFailed: boolean,
) {
  const nextParams = new URLSearchParams(searchParams);
  nextParams.delete("auth");
  nextParams.delete("error");

  if (authFailed) {
    nextParams.set("auth", "failed");
  }

  const query = nextParams.toString();
  return query ? `${pathname}?${query}` : pathname;
}

export function ConversationAccountPrompt({
  hasConversations,
}: ConversationAccountPromptProps) {
  const pathname = usePathname();
  const searchParams = useSearchParams();
  const { data: session, isPending } = authClient.useSession();
  const oauthFailed = searchParams.get("auth") === "failed";
  const oauthError = oauthFailed
    ? searchParams.get("error") === "access_denied"
      ? "Google sign-in was cancelled. Your conversations are still available in this guest session."
      : "Google sign-in did not finish. Your conversations are still available, so you can try again."
    : null;
  const [dialogOpen, setDialogOpen] = useState(oauthFailed);
  const isAnonymous = Boolean(
    session?.user &&
    (session.user as typeof session.user & { isAnonymous?: boolean })
      .isAnonymous === true,
  );
  const callbackURL = useMemo(
    () => buildReturnURL(pathname, searchParams, false),
    [pathname, searchParams],
  );
  const errorCallbackURL = useMemo(
    () => buildReturnURL(pathname, searchParams, true),
    [pathname, searchParams],
  );

  if (isPending || !hasConversations || !isAnonymous) return null;

  return (
    <>
      <section className="mx-3 mb-3 rounded-xl border border-sidebar-border bg-sidebar-accent/40 p-3">
        <div className="flex items-center gap-2 text-xs font-medium text-sidebar-foreground">
          <ShieldCheck className="size-4 text-primary" aria-hidden="true" />
          Keep your conversations
        </div>
        <p className="mt-1.5 text-[11px] leading-4 text-muted-foreground">
          Sign in to keep these guest conversations with your account.
        </p>
        <Button
          type="button"
          variant="outline"
          size="sm"
          className="mt-3 w-full bg-background text-xs"
          onClick={() => setDialogOpen(true)}
        >
          Save with Google
        </Button>
      </section>

      <AuthenticationDialog
        open={dialogOpen}
        onOpenChangeAction={setDialogOpen}
        callbackURL={callbackURL}
        errorCallbackURL={errorCallbackURL}
        errorMessage={oauthError}
        purpose="conversations"
      />
    </>
  );
}
