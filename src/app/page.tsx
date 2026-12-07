import { MindnestLanding } from "@/components/landing/mindnest-landing";
import ChatPage from "./chat/page";

export default async function Home({ searchParams }: PageProps<"/">) {
  const params = await searchParams;
  if (params.conversation) return <ChatPage />;
  return <MindnestLanding />;
}
