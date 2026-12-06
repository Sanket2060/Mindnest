import { LoaderCircle } from "lucide-react";

export default function LoginLoading() {
  return (
    <main className="flex min-h-dvh items-center justify-center px-4">
      <div
        className="flex items-center gap-3 text-sm text-muted-foreground"
        role="status"
        aria-label="Checking your sign-in status"
      >
        <LoaderCircle className="size-5 animate-spin" aria-hidden="true" />
        Checking your sign-in status…
      </div>
    </main>
  );
}
