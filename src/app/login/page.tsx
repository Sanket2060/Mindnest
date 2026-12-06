import type { Metadata } from "next";
import { headers } from "next/headers";
import { redirect } from "next/navigation";

import { LoginCard } from "@/features/auth/components/login-card";
import { auth } from "@/features/auth/server/auth";

export const metadata: Metadata = {
  title: "Sign in | Serenity",
  description: "Optionally sign in with Google to save your Serenity journal.",
};

type LoginPageProps = {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
};

function getOAuthErrorMessage(error: string | string[] | undefined) {
  const errorCode = Array.isArray(error) ? error[0] : error;

  if (!errorCode) return null;
  if (errorCode === "access_denied") {
    return "Google sign-in was cancelled. You can try again whenever you're ready.";
  }
  if (errorCode === "state_mismatch") {
    return "Your sign-in session expired. Please try again.";
  }

  return "Google sign-in couldn't be completed. Please try again.";
}

export default async function LoginPage({ searchParams }: LoginPageProps) {
  const session = await auth.api.getSession({ headers: await headers() });

  if (session) {
    redirect("/journal");
  }

  const params = await searchParams;

  return (
    <main className="relative flex min-h-dvh items-center justify-center overflow-hidden px-4 py-10 sm:px-6">
      <div
        aria-hidden="true"
        className="absolute inset-0 bg-[radial-gradient(circle_at_top_left,color-mix(in_oklch,var(--primary)_12%,transparent),transparent_42%),radial-gradient(circle_at_bottom_right,color-mix(in_oklch,var(--accent)_70%,transparent),transparent_45%)]"
      />
      <div
        aria-hidden="true"
        className="absolute left-[8%] top-[12%] size-32 rounded-full border border-primary/10 sm:size-48"
      />
      <LoginCard initialError={getOAuthErrorMessage(params.error)} />
    </main>
  );
}
