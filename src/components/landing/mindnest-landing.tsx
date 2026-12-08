"use client";

import { useState } from "react";
import Link from "next/link";
import {
  ArrowRight,
  Leaf,
  LockKeyhole,
  Mic,
  Pencil,
  ShieldCheck,
  Smile,
  Meh,
  Frown,
  Laugh,
} from "lucide-react";
import { MarketingHeader } from "./marketing-header";
import styles from "./mindnest-landing.module.css";

const moods = [
  { label: "Feeling low", Icon: Frown },
  { label: "Feeling okay", Icon: Meh },
  { label: "Feeling good", Icon: Smile },
  { label: "Feeling peaceful", Icon: Laugh },
];
const waveform = [
  7, 10, 5, 12, 9, 18, 12, 23, 29, 19, 32, 21, 13, 19, 27, 14, 10, 23, 15, 30,
  17, 12, 15, 9, 6, 8,
];

export function MindnestLanding() {
  const [mood, setMood] = useState(3);

  return (
    <section
      className={styles.landing}
      id="home"
      aria-label="Welcome to Mindnest"
    >
      <MarketingHeader />

      <section className={styles.hero} aria-labelledby="hero-title">
        <h1 id="hero-title">
          A place to let your
          <br className={styles.desktopBreak} /> thoughts unfold.
        </h1>
        <p className={styles.subtitle}>
          Speak your mind, reflect on your day, and rediscover yourself.
          <br className={styles.desktopBreak} /> One conversation at a time.
        </p>
        <Link href="/journal" className={`${styles.cta} ${styles.heroCta}`}>
          Start journaling <ArrowRight size={25} />
        </Link>
      </section>

      <section
        className={styles.features}
        id="features"
        aria-label="A glimpse inside Mindnest"
      >
        <article className={`${styles.glass} ${styles.session}`}>
          <Leaf size={24} strokeWidth={1.8} />
          <div className={styles.date}>
            <strong>06</strong>
            <span>Apr</span>
          </div>
          <h2>
            Today’s <br />
            session
          </h2>
          <p>
            A fresh space for
            <br /> your thoughts.
          </p>
          <Link href="/journal" className={styles.begin}>
            <Pencil size={21} /> Begin writing <ArrowRight size={21} />
          </Link>
        </article>
        <article className={`${styles.glass} ${styles.mood}`}>
          <h2>Mood today</h2>
          <div
            className={styles.moods}
            role="group"
            aria-label="Try a mood check-in"
          >
            {moods.map(({ label, Icon }, index) => (
              <button
                key={label}
                aria-label={label}
                aria-pressed={mood === index}
                onClick={() => setMood(index)}
                className={mood === index ? styles.selectedMood : ""}
              >
                <Icon size={28} strokeWidth={1.6} />
              </button>
            ))}
          </div>
          <p aria-live="polite">{moods[mood].label}</p>
        </article>
        <article className={`${styles.glass} ${styles.reflection}`}>
          <span className={styles.quote} aria-hidden="true">
            “
          </span>
          <div>
            <h2>Daily reflection</h2>
            <p aria-live="polite">
              “I felt more present today. There’s a quiet sense of progress, and
              I’m proud of that.”
            </p>
          </div>
          <span className={styles.ellipsis} aria-hidden="true">
            •••
          </span>
        </article>
        <Link
          href="/journal"
          className={`${styles.glass} ${styles.voice}`}
          aria-label="Start a voice journal"
        >
          <span className={styles.mic}>
            <Mic size={31} />
          </span>
          <div>
            <h2>Voice journal</h2>
            <div className={styles.audio}>
              <div className={styles.wave} aria-hidden="true">
                {waveform.map((height, index) => (
                  <i key={index} style={{ height }} />
                ))}
              </div>
              <span>00:42</span>
            </div>
          </div>
        </Link>
        <article className={`${styles.glass} ${styles.privacy}`}>
          <div>
            <h2>
              <LockKeyhole size={23} /> Your privacy, always
            </h2>
            <p>
              Your thoughts are personal.
              <br />
              Take a moment just for you.
            </p>
          </div>
          <ShieldCheck className={styles.shield} size={49} strokeWidth={1.5} />
        </article>
      </section>
    </section>
  );
}
