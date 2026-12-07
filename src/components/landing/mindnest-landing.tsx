"use client";

import { useState, useRef, useEffect } from "react";
import Link from "next/link";
import {
  ArrowRight,
  Leaf,
  LockKeyhole,
  Menu,
  Mic,
  Pencil,
  ShieldCheck,
  Smile,
  Meh,
  Frown,
  Laugh,
  X,
} from "lucide-react";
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
  const [menuOpen, setMenuOpen] = useState(false);
  const [mood, setMood] = useState(3);
  const [panel, setPanel] = useState<"tips" | "about" | null>(null);
  const dialog = useRef<HTMLDialogElement>(null);
  const navbar = useRef<HTMLElement>(null);
  useEffect(() => {
    if (!menuOpen) return;
    const dismiss = (event: PointerEvent) => {
      if (!navbar.current?.contains(event.target as Node)) setMenuOpen(false);
    };
    const escape = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        setMenuOpen(false);
        navbar.current
          ?.querySelector<HTMLButtonElement>("[aria-controls]")
          ?.focus();
      }
    };
    document.addEventListener("pointerdown", dismiss);
    document.addEventListener("keydown", escape);
    return () => {
      document.removeEventListener("pointerdown", dismiss);
      document.removeEventListener("keydown", escape);
    };
  }, [menuOpen]);
  useEffect(() => {
    if (panel) dialog.current?.showModal();
    else dialog.current?.close();
  }, [panel]);

  return (
    <section
      className={styles.landing}
      id="home"
      aria-label="Welcome to Mindnest"
    >
      <header ref={navbar} className={styles.navbar}>
        <Link href="/" className={styles.brand} aria-label="Mindnest home">
          mindnest<span>.</span>
        </Link>
        <nav
          id="landing-navigation"
          aria-label="Main navigation"
          className={`${styles.navLinks} ${menuOpen ? styles.navOpen : ""}`}
        >
          <a
            className={styles.active}
            aria-current="page"
            href="#home"
            onClick={() => setMenuOpen(false)}
          >
            Home
          </a>
          <a href="#features" onClick={() => setMenuOpen(false)}>
            Features
          </a>
          <button
            onClick={() => {
              setPanel("tips");
              setMenuOpen(false);
            }}
          >
            Journal Tips
          </button>
          <button
            onClick={() => {
              setPanel("about");
              setMenuOpen(false);
            }}
          >
            About
          </button>
        </nav>
        <Link href="/journal" className={`${styles.cta} ${styles.navCta}`}>
          Start journaling <ArrowRight size={21} />
        </Link>
        <button
          className={styles.menuToggle}
          aria-label={menuOpen ? "Close navigation" : "Open navigation"}
          aria-expanded={menuOpen}
          aria-controls="landing-navigation"
          onClick={() => setMenuOpen(!menuOpen)}
        >
          {menuOpen ? <X /> : <Menu />}
        </button>
      </header>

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
      <dialog
        ref={dialog}
        className={styles.modal}
        onCancel={() => setPanel(null)}
        onClick={(event) => {
          if (event.target === event.currentTarget) setPanel(null);
        }}
        aria-labelledby="panel-title"
      >
        <button
          className={styles.close}
          aria-label="Close"
          onClick={() => setPanel(null)}
        >
          <X />
        </button>
        <Leaf size={30} />
        <h2 id="panel-title">
          {panel === "tips"
            ? "A little room to reflect."
            : "Welcome to mindnest."}
        </h2>
        {panel === "tips" ? (
          <ul>
            <li>Start with how you’re feeling right now.</li>
            <li>Notice one small moment from your day.</li>
            <li>Write freely, or say your thoughts out loud.</li>
            <li>There’s no perfect entry. A few words are enough.</li>
          </ul>
        ) : (
          <p>
            Mindnest is a quiet space to put your thoughts into words. Take a
            moment for yourself, reflect on your day, and begin one conversation
            at a time.
          </p>
        )}
        <Link className={styles.cta} href="/journal">
          Start journaling <ArrowRight size={20} />
        </Link>
      </dialog>
    </section>
  );
}
