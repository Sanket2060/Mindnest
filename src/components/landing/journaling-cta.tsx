import Link from "next/link";
import {
  ArrowRight,
  Infinity as InfinityIcon,
  LockKeyhole,
  Mic,
  Play,
} from "lucide-react";
import styles from "./journaling-cta.module.css";

export function JournalingCta() {
  return (
    <section className={styles.section} aria-labelledby="journaling-cta-title">
      <div className={styles.content}>
        <p className={styles.eyebrow}>
          <span aria-hidden="true" />
          Ready when you are
          <span aria-hidden="true" />
        </p>
        <h2 id="journaling-cta-title">Start your journaling journey today.</h2>
        <p className={styles.description}>
          A simple, private space to talk, reflect, and keep a record
          <br className={styles.lineBreak} /> of the days that matter.
        </p>
        <div className={styles.actions}>
          <Link href="/journal" className={styles.primary}>
            Try Mindnest free <ArrowRight size={25} aria-hidden="true" />
          </Link>
          <a href="#how-it-works" className={styles.secondary}>
            <Play size={27} strokeWidth={1.7} aria-hidden="true" />
            See how it works
          </a>
        </div>
        <ul className={styles.benefits}>
          <li>
            <Mic aria-hidden="true" />
            <span>Voice-first journaling</span>
          </li>
          <li>
            <LockKeyhole aria-hidden="true" />
            <span>Private and secure</span>
          </li>
          <li>
            <InfinityIcon aria-hidden="true" />
            <span>Free to get started</span>
          </li>
        </ul>
      </div>
      <svg
        className={styles.bottomWave}
        viewBox="0 0 1440 150"
        preserveAspectRatio="none"
        aria-hidden="true"
      >
        <path d="M0 62C170 62 230 132 380 132C560 132 690 106 900 106C1080 106 1150 138 1260 96C1330 68 1390 34 1440 26V150H0Z" />
      </svg>
    </section>
  );
}
