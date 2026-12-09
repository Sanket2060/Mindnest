import type { Metadata } from "next";
import { MindnestLanding } from "@/components/landing/mindnest-landing";
import ChatPage from "./chat/page";
import { HowItWorks } from "@/components/landing/how-it-works";
import { MomentsPreview } from "@/components/landing/moments-preview";
import { PrivacyTrust } from "@/components/landing/privacy-trust";
import { LandingFaq } from "@/components/landing/landing-faq";
import { JournalingCta } from "@/components/landing/journaling-cta";
import { SiteFooter } from "@/components/landing/site-footer";
import styles from "@/components/landing/landing-page.module.css";
import { publicMetadata } from "@/lib/seo";

export async function generateMetadata({
  searchParams,
}: PageProps<"/">): Promise<Metadata> {
  const params = await searchParams;
  if (params.conversation) {
    return {
      title: "Conversation | Mindnest",
      robots: { index: false, follow: false },
    };
  }

  return publicMetadata({
    title: "Mindnest — A place for your thoughts",
    description:
      "Mindnest is a private space to speak or write about your day, reflect on your thoughts, and keep a personal journal.",
    path: "/",
  });
}

export default async function Home({ searchParams }: PageProps<"/">) {
  const params = await searchParams;
  if (params.conversation) return <ChatPage />;
  return (
    <div id="top" className={styles.page}>
      <main>
        <MindnestLanding />
        <HowItWorks />
        <MomentsPreview />
        <PrivacyTrust />
        <LandingFaq />
        <JournalingCta />
      </main>
      <SiteFooter />
    </div>
  );
}
