import Link from "next/link";
import { ArrowRight, ArrowUp, Leaf } from "lucide-react";
import styles from "./site-footer.module.css";

export function SiteFooter() {
  return (
    <footer className={styles.footer}>
      <svg
        className={styles.topWave}
        viewBox="0 0 1440 150"
        preserveAspectRatio="none"
        aria-hidden="true"
      >
        <path d="M0 62C170 62 230 132 380 132C560 132 690 106 900 106C1080 106 1150 138 1260 96C1330 68 1390 34 1440 26V150H0Z" />
      </svg>
      <div className={styles.inner}>
        <div className={styles.top}>
          <div className={styles.brandBlock}>
            <Link href="/" className={styles.brand} aria-label="Mindnest home">
              mindnest<span>.</span>
            </Link>
            <p>
              A little space for your thoughts.
              <br />A little more room to grow.
            </p>
            <span className={styles.brandNote}>
              <Leaf size={16} aria-hidden="true" />
              One reflection at a time.
            </span>
          </div>
          <nav className={styles.navigation} aria-label="Footer navigation">
            <div className={styles.linkGroup}>
              <h2>Explore</h2>
              <a href="#home">Home</a>
              <a href="#how-it-works">How it works</a>
              <a href="#moments-title">Your reflections</a>
              <a href="#faq">FAQs</a>
            </div>
            <div className={styles.linkGroup}>
              <h2>Your space</h2>
              <Link href="/journal">Start a journal</Link>
              <Link href="/chat">Talk it through</Link>
              <Link href="/login">Sign in</Link>
              <a href="#privacy-title">Privacy &amp; trust</a>
            </div>
          </nav>
          <div className={styles.invitation}>
            <span className={styles.invitationLabel}>A moment for you</span>
            <h2>
              Make room for{" "}
              <br />
              what’s on your mind.
            </h2>
            <Link href="/journal">
              Begin your reflection <ArrowRight size={20} aria-hidden="true" />
            </Link>
          </div>
        </div>
        <div className={styles.bottom}>
          <p>© {new Date().getFullYear()} Mindnest. All rights reserved.</p>
          <span className={styles.signoff}>A softer end to your day.</span>
          <a href="#home" className={styles.backToTop}>
            Back to top <ArrowUp size={17} aria-hidden="true" />
          </a>
        </div>
      </div>
    </footer>
  );
}
