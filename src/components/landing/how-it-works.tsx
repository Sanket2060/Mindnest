import { Clock3, Mic, Quote, Sprout, Sparkles } from "lucide-react";
import styles from "./how-it-works.module.css";

const steps = [
  {
    title: "Start anytime",
    description: "Come back whenever you want to. No streaks. No pressure.",
    illustration: "calendar",
  },
  {
    title: "Get a thoughtful question",
    description:
      "Mindnest begins with a meaningful prompt to help you open up.",
    illustration: "question",
  },
  {
    title: "Speak your heart out",
    description:
      "Answer naturally with your voice instead of struggling to write.",
    illustration: "voice",
  },
  {
    title: "Let it adapt to you",
    description:
      "As you share, the next questions become more personal and relevant.",
    illustration: "adapt",
  },
  {
    title: "End feeling lighter",
    description: "Reflect on your day and leave with a little more clarity.",
    illustration: "reflection",
  },
] as const;

function Illustration({
  type,
}: {
  type: (typeof steps)[number]["illustration"];
}) {
  return (
    <div className={styles.illustration} aria-hidden="true">
      <span className={styles.rays}>
        <i />
        <i />
        <i />
      </span>
      {type === "calendar" && (
        <div className={styles.calendar}>
          <div className={styles.calendarTop}>
            <i />
            <i />
          </div>
          <div className={styles.days}>
            {Array.from({ length: 8 }, (_, i) => (
              <i key={i} />
            ))}
          </div>
          <span className={styles.clock}>
            <Clock3 />
          </span>
        </div>
      )}
      {type === "question" && (
        <div className={styles.question}>
          <div className={styles.backSheet} />
          <div className={styles.frontSheet}>
            <Quote fill="currentColor" />
            <span />
            <span />
          </div>
        </div>
      )}
      {type === "voice" && (
        <div className={styles.recorder}>
          <span className={styles.microphone}>
            <Mic />
          </span>
          <div className={styles.wave}>
            {[9, 14, 23, 15, 30, 21, 12, 18, 26, 14, 8, 13, 10, 8].map(
              (height, i) => (
                <i key={i} style={{ height }} />
              ),
            )}
          </div>
        </div>
      )}
      {type === "adapt" && (
        <div className={styles.adapt}>
          <Sparkles className={styles.sparkles} />
          <div className={styles.message}>
            <span />
            <span />
          </div>
          <svg className={styles.replyArrow} viewBox="0 0 50 60">
            <path d="M15 2 C2 32 8 48 38 46 M30 39 L39 46 L30 51" />
          </svg>
          <div className={styles.reply}>
            <span />
            <span />
          </div>
        </div>
      )}
      {type === "reflection" && (
        <div className={styles.journal}>
          <Sprout />
          <span />
          <span />
          <svg
            className={styles.hills}
            viewBox="0 0 180 55"
            preserveAspectRatio="none"
          >
            <path d="M0 55 Q45 12 85 34 T180 9 V55Z" />
          </svg>
        </div>
      )}
    </div>
  );
}

export function HowItWorks() {
  return (
    <section
      className={styles.section}
      id="how-it-works"
      aria-labelledby="how-it-works-title"
    >
      <div className={styles.leavesTop} aria-hidden="true">
        {Array.from({ length: 6 }, (_, i) => (
          <i key={i} />
        ))}
      </div>
      <header className={styles.heading}>
        <p className={styles.eyebrow}>How it works</p>
        <h2 id="how-it-works-title">
          Five questions to
          <br /> unwind your day.
        </h2>
        <p className={styles.subtitle}>
          Thoughtfully crafted prompts that help you slow down,
          <br /> speak freely, and reflect at your own pace.
        </p>
      </header>
      <div className={styles.timeline}>
        <svg
          className={styles.path}
          viewBox="0 0 120 1165"
          preserveAspectRatio="none"
          aria-hidden="true"
        >
          <defs>
            <linearGradient id="mindnest-path" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0" stopColor="#cbdcbc" stopOpacity="0" />
              <stop offset=".12" stopColor="#b4cda7" />
              <stop offset=".65" stopColor="#79a471" />
              <stop offset=".9" stopColor="#8cb281" />
              <stop offset="1" stopColor="#cbdcbc" stopOpacity="0" />
            </linearGradient>
          </defs>
          <path
            d="M20 0 C130 45 100 110 60 170 C-10 240 -10 310 60 380 C130 450 130 520 60 590 C-10 660 -10 730 60 800 C130 870 130 940 60 1010 C-10 1080 -10 1130 40 1165"
            fill="none"
            stroke="url(#mindnest-path)"
            strokeWidth="4"
          />
        </svg>
        <ol className={styles.steps}>
          {steps.map((step, index) => (
            <li key={step.illustration} className={styles.step}>
              <span className={styles.number} aria-hidden="true">
                <span className={styles.numberText}>{index + 1}</span>
              </span>
              <article className={styles.card}>
                <div className={styles.copy}>
                  <h3>{step.title}</h3>
                  <p>{step.description}</p>
                </div>
                <Illustration type={step.illustration} />
              </article>
            </li>
          ))}
        </ol>
      </div>
      <div className={styles.leavesBottom} aria-hidden="true">
        {Array.from({ length: 6 }, (_, i) => (
          <i key={i} />
        ))}
      </div>
    </section>
  );
}
