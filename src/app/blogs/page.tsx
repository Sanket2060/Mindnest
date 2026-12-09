import type { Metadata } from "next";
import Link from "next/link";
import { ArrowRight } from "lucide-react";
import { MarketingHeader } from "@/components/landing/marketing-header";
import { SiteFooter } from "@/components/landing/site-footer";
import styles from "@/components/landing/marketing-page.module.css";
import { posts } from "./posts";
import { publicMetadata } from "@/lib/seo";

export const metadata: Metadata = publicMetadata({
  title: "Blogs | Mindnest",
  description:
    "Gentle ideas and prompts for everyday reflection from Mindnest.",
  path: "/blogs",
});

export default function BlogsPage() {
  return (
    <div id="top" className={styles.page}>
      <MarketingHeader />
      <main className={styles.main}>
        <section className={styles.section} aria-labelledby="articles-title">
          <div className={styles.inner}>
            <div className={styles.sectionHead}>
              <p className={styles.eyebrow}>Explore the journal</p>
              <h1 id="articles-title">Find a place to begin.</h1>
              <p>
                Read at your own pace, then take a thought into your own
                journal.
              </p>
            </div>
            <div className={styles.articleGrid}>
              {posts.map((post) => (
                <article key={post.slug} className={styles.articleCard}>
                  <span className={styles.category}>{post.category}</span>
                  <h2>{post.title}</h2>
                  <p>{post.excerpt}</p>
                  <Link href={`/blogs/${post.slug}`}>
                    Read article <ArrowRight size={19} aria-hidden="true" />
                  </Link>
                </article>
              ))}
            </div>
          </div>
        </section>
        <section className={styles.closing}>
          <h2>Your own words are waiting.</h2>
          <p>Start with one question and see where it takes you.</p>
          <Link href="/journal" className={styles.primary}>
            Start journaling <ArrowRight size={20} aria-hidden="true" />
          </Link>
        </section>
      </main>
      <SiteFooter />
    </div>
  );
}
