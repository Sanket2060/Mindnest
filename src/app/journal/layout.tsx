import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "Journal | Mindnest",
  robots: { index: false, follow: false },
};

export default function JournalLayout({ children }: LayoutProps<"/journal">) {
  return children;
}
