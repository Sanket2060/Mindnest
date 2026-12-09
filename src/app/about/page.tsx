import type { Metadata } from "next";
import { MarketingHeader } from "@/components/landing/marketing-header";
import { SiteFooter } from "@/components/landing/site-footer";
import pageStyles from "@/components/landing/marketing-page.module.css";
import styles from "./about.module.css";
import { publicMetadata } from "@/lib/seo";

export const metadata: Metadata = publicMetadata({
  title: "About Sanket and Mindnest | Mindnest",
  description:
    "The story behind Mindnest, written by its creator, Sanket Karki.",
  path: "/about",
});

export default function AboutPage() {
  return (
    <div id="top" className={pageStyles.page}>
      <MarketingHeader />
      <main className={pageStyles.main}>
        <article className={styles.story}>
          <header className={styles.intro}>
            <p className={styles.eyebrow}>A note from the creator</p>
            <h1>The story behind Mindnest</h1>
            <p>
              Hi, I&apos;m Sanket Karki, a software developer and the creator of
              Mindnest.
            </p>
          </header>

          <div className={styles.body}>
            <p>
              I believe we often overestimate our problems in the present and
              underestimate the good moments in our lives. We get so caught up
              in our everyday worries that we rarely take a moment to reflect on
              how we feel, what we&apos;ve experienced, and how far we&apos;ve
              come.
            </p>
            <p>That&apos;s why I created Mindnest.</p>
            <p>
              I wanted to build a space where expressing yourself feels natural,
              without the pressure of figuring out what to write or where to
              begin.
            </p>

            <h2>Why voice-first?</h2>
            <p>
              I believe there&apos;s a little magic in speaking your feelings
              out loud. Sometimes, simply expressing what&apos;s on your mind
              can make you feel lighter. It allows you to relax, understand your
              thoughts, and look at things from a different perspective.
            </p>
            <p>
              That&apos;s why I chose to make Mindnest a voice-first journaling
              experience. Instead of staring at a blank page, you can simply
              speak your mind, answer meaningful questions, and let your
              thoughts flow naturally.
            </p>
            <p>
              Over time, these little reflections become a collection of
              memories. When you revisit them months or years later, you might
              realize that some of the things you once worried about
              weren&apos;t as overwhelming as they seemed, and that the ordinary
              moments were more special than you realized.
            </p>
            <p>
              Mindnest is more than just a journaling tool. It&apos;s a little
              space for yourself, your thoughts, and the memories you want to
              carry forward.
            </p>
            <p className={styles.closingLine}>
              Because every day holds something worth remembering.
            </p>

            <hr className={styles.divider} />
            <section className={styles.connect} aria-labelledby="connect-title">
              <h2 id="connect-title">Let&apos;s connect</h2>
              <p>
                I&apos;d love to hear your thoughts, feedback, or ideas about
                Mindnest and how we can make it better.
              </p>
              <p className={styles.signature}>
                — <strong>Sanket Karki</strong>, Creator of Mindnest
              </p>
              <nav
                className={styles.socials}
                aria-label="Sanket Karki's social profiles"
              >
                <a
                  href="https://x.com/Sanket20894773"
                  target="_blank"
                  rel="noopener noreferrer"
                >
                  X (Twitter)
                </a>
                <span aria-hidden="true">·</span>
                <a
                  href="https://www.linkedin.com/in/sanket-karki-942617184/"
                  target="_blank"
                  rel="noopener noreferrer"
                >
                  LinkedIn
                </a>
                <span aria-hidden="true">·</span>
                <a
                  href="https://github.com/Sanket2060"
                  target="_blank"
                  rel="noopener noreferrer"
                >
                  GitHub
                </a>
              </nav>
            </section>
          </div>
        </article>
      </main>
      <SiteFooter />
    </div>
  );
}
