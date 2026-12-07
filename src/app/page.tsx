import { MindnestLanding } from "@/components/landing/mindnest-landing";
import ChatPage from "./chat/page";
import { HowItWorks } from "@/components/landing/how-it-works";

export default async function Home({ searchParams }: PageProps<"/">) {
  const params = await searchParams;
  if (params.conversation) return <ChatPage />;
  return (
    <main>
      <MindnestLanding />
      <HowItWorks />
    </main>
  );
}
