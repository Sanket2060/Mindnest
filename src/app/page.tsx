import { MindnestLanding } from "@/components/landing/mindnest-landing";
import ChatPage from "./chat/page";
import { HowItWorks } from "@/components/landing/how-it-works";
import { MomentsPreview } from "@/components/landing/moments-preview";
import { PrivacyTrust } from "@/components/landing/privacy-trust";
import { LandingFaq } from "@/components/landing/landing-faq";
import { JournalingCta } from "@/components/landing/journaling-cta";
import { SiteFooter } from "@/components/landing/site-footer";
import styles from "@/components/landing/landing-page.module.css";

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
