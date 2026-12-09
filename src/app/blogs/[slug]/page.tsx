import type { Metadata } from "next";
import Link from "next/link";
import { ArrowLeft, ArrowRight } from "lucide-react";
import { notFound } from "next/navigation";
import { MarketingHeader } from "@/components/landing/marketing-header";
import { SiteFooter } from "@/components/landing/site-footer";
import styles from "@/components/landing/marketing-page.module.css";
import { getPost, posts } from "../posts";
import { publicMetadata } from "@/lib/seo";

type Props = { params: Promise<{ slug: string }> };

export function generateStaticParams() {
  return posts.map(({ slug }) => ({ slug }));
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const post = getPost((await params).slug);
  return post
    ? publicMetadata({
        title: `${post.title} | Mindnest`,
        description: post.excerpt,
        path: `/blogs/${post.slug}`,
        type: "article",
      })
    : {
        title: "Article not found | Mindnest",
        robots: { index: false, follow: false },
      };
}

export default async function BlogArticlePage({ params }: Props) {
  const post = getPost((await params).slug);
  if (!post) notFound();

  return (
    <div id="top" className={styles.page}>
      <MarketingHeader />
      <main className={styles.main}>
        <section className={styles.hero}>
          <div className={styles.inner}>
            <p className={styles.eyebrow}>{post.category}</p>
            <h1>{post.title}</h1>
            <p className={styles.lead}>{post.excerpt}</p>
          </div>
        </section>
        <article className={styles.section}>
          <div className={styles.prose}>
            <Link href="/blogs" className={styles.backLink}>
              <ArrowLeft size={18} aria-hidden="true" /> All articles
            </Link>
            {post.sections.map((section) => (
              <section key={section.heading}>
                <h2>{section.heading}</h2>
                {section.paragraphs.map((paragraph) => (
                  <p key={paragraph}>{paragraph}</p>
                ))}
              </section>
            ))}
          </div>
        </article>
        <section className={styles.closing}>
          <h2>Keep the thought going.</h2>
          <p>Bring what stood out to your own reflection.</p>
          <Link href="/journal" className={styles.primary}>
            Start journaling <ArrowRight size={20} aria-hidden="true" />
          </Link>
        </section>
      </main>
      <SiteFooter />
    </div>
  );
}
