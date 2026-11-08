import { Suspense } from "react";
import { JournalPage } from "@/components/journal/journal-page";

export default function Journal() {
  return (
    <Suspense>
      <JournalPage />
    </Suspense>
  );
}
