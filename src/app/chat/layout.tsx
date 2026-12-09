import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "Chat | Mindnest",
  robots: { index: false, follow: false },
};

export default function ChatLayout({ children }: LayoutProps<"/chat">) {
  return children;
}
