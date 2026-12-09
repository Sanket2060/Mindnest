import type { Metadata } from "next";
import Link from "next/link";
import {
  ArrowRight,
  BookOpenText,
  Mic,
  PencilLine,
  Sparkles,
  History,
  Heart,
} from "lucide-react";
import { MarketingHeader } from "@/components/landing/marketing-header";
import { SiteFooter } from "@/components/landing/site-footer";
import styles from "@/components/landing/marketing-page.module.css";
import { publicMetadata } from "@/lib/seo";

export const metadata: Metadata = publicMetadata({
  title: "Features | Mindnest",
  description: "Explore Mindnest's guided, voice-first journaling experience.",
  path: "/features",
});

const features = [
  {
    icon: Sparkles,
    title: "A question to begin",
    description:
      "Start with a thoughtful prompt when a blank page feels like too much. Take the conversation at your own pace.",
  },
  {
    icon: Mic,
    title: "Speak or type",
    description:
      "Answer out loud or write it down. Review your words and make edits as you go.",
  },
  {
    icon: BookOpenText,
    title: "A journal from your day",
    description:
      "Bring your answers together into a reflection you can review before saving.",
  },
  {
    icon: Heart,
    title: "Notice how you feel",
    description:
      "Choose a mood for your reflection and give that moment a little more context.",
  },
  {
    icon: PencilLine,
    title: "Your words, your way",
    description:
      "Adjust your answers and journal summary during a session so the entry sounds like you.",
  },
  {
    icon: History,
    title: "Come back to it",
    description:
      "Sign in to save your journal and return to past reflections in your history.",
  },
];

const bars = [8, 14, 22, 13, 30, 19, 11, 24, 34, 18, 12, 25, 16, 9, 15, 27, 12];

export default function FeaturesPage() {
  return (
    <div id="top" className={styles.page}>
      <MarketingHeader />
      <main className={styles.main}>
        <section className={styles.section} aria-labelledby="features-title">
          <div className={styles.inner}>
            <div className={styles.sectionHead}>
              <p className={styles.eyebrow}>What you can do</p>
              <h1 id="features-title">
                Everything you need to find your words.
              </h1>
              <p>
                Simple tools for the moments when you want to pause and reflect.
              </p>
            </div>
            <div className={styles.featureGrid}>
              {features.map(({ icon: Icon, title, description }) => (
                <article key={title} className={styles.featureCard}>
                  <Icon aria-hidden="true" />
                  <h3>{title}</h3>
                  <p>{description}</p>
                </article>
              ))}
            </div>
          </div>
        </section>

        <section
          className={`${styles.section} ${styles.sage}`}
          aria-labelledby="flow-title"
        >
          <div className={`${styles.inner} ${styles.split}`}>
            <div className={styles.splitCopy}>
              <p className={styles.eyebrow}>A simple rhythm</p>
              <h2 id="flow-title">
                Begin where you are. Leave with a record of it.
              </h2>
              <p>
                There is no streak to maintain and no perfect entry to write.
                Just a little space to notice what mattered today.
              </p>
              <ol className={styles.steps}>
                <li>
                  <span className={styles.stepNumber}>1</span>
                  <span>Choose to speak or type your answer.</span>
                </li>
                <li>
                  <span className={styles.stepNumber}>2</span>
                  <span>Follow five questions, one at a time.</span>
                </li>
                <li>
                  <span className={styles.stepNumber}>3</span>
                  <span>
                    Review your journal and save it if you want to return.
                  </span>
                </li>
              </ol>
            </div>
            <div
              className={styles.preview}
              aria-label="Illustration of a journal prompt and voice answer"
            >
              <div className={styles.prompt}>
                <span>QUESTION 01 OF 05</span>
                <p>What is one moment from today you want to remember?</p>
              </div>
              <div className={styles.voiceBar}>
                <Mic size={30} aria-hidden="true" />
                <span className={styles.wave} aria-hidden="true">
                  {bars.map((height, index) => (
                    <i key={index} style={{ height }} />
                  ))}
                </span>
              </div>
            </div>
          </div>
        </section>

        <section className={styles.closing}>
          <h2>A quiet moment can start here.</h2>
          <p>Take the first question whenever you are ready.</p>
          <Link href="/journal" className={styles.primary}>
            Start journaling <ArrowRight size={20} aria-hidden="true" />
          </Link>
        </section>
      </main>
      <SiteFooter />
    </div>
  );
}
