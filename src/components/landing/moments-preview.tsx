"use client";

import { useState } from "react";
import { Coffee, Frown, Search, Smile, X } from "lucide-react";
import styles from "./moments-preview.module.css";

const moods = ["All", "Happy", "Calm", "Sad"] as const;
type Mood = (typeof moods)[number];
const icons = { Happy: Smile, Calm: Coffee, Sad: Frown };
const entries = [
  {
    date: "Dec 7, 2026",
    iso: "2026-12-07",
    title: "An evening with friends",
    text: "We went out for coffee and talked for hours.",
    mood: "Happy",
  },
  {
    date: "Nov 24, 2026",
    iso: "2026-11-24",
    title: "A much-needed break",
    text: "Spending time with friends helped me unwind.",
    mood: "Calm",
  },
  {
    date: "Oct 12, 2026",
    iso: "2026-10-12",
    title: "A conversation I needed",
    text: "I finally shared my worries with my friends.",
    mood: "Sad",
  },
  {
    date: "Sep 18, 2026",
    iso: "2026-09-18",
    title: "A small achievement",
    text: "Finally finished a project I had been working on.",
    mood: "Happy",
  },
] as const;

function LeafBranch({ className }: { className: string }) {
  return (
    <svg
      className={className}
      viewBox="0 0 180 170"
      fill="none"
      aria-hidden="true"
    >
      <path
        d="M15 0C55 45 71 94 153 155M50 50L108 36M71 90L39 120M100 121L145 102"
        stroke="#8dab78"
        strokeWidth="2"
      />
      <path
        d="M37 35C8 31 7 6 14 0C43 3 49 15 37 35ZM52 50C65 11 103 12 131 31C103 48 76 54 52 50ZM70 86C35 75 24 101 37 133C60 120 70 108 70 86ZM93 111C93 77 118 72 153 92C140 115 118 123 93 111ZM115 137C80 126 74 146 85 167C107 163 117 153 115 137Z"
        fill="#a3bf87"
      />
      <path
        d="M52 50C65 11 103 12 131 31C103 48 76 54 52 50ZM93 111C93 77 118 72 153 92C140 115 118 123 93 111Z"
        fill="#7fa366"
        opacity=".45"
      />
    </svg>
  );
}

export function MomentsPreview() {
  const [query, setQuery] = useState("");
  const [mood, setMood] = useState<Mood>("All");
  const term = query.trim();
  const filtered = entries.filter(
    (entry) =>
      (mood === "All" || entry.mood === mood) &&
      `${entry.title} ${entry.text}`.toLowerCase().includes(term.toLowerCase()),
  );

  return (
    <section className={styles.section} aria-labelledby="moments-title">
      <LeafBranch className={styles.leavesTop} />
      <LeafBranch className={styles.leavesBottom} />
      <header className={styles.heading}>
        <p className={styles.eyebrow}>Your reflections</p>
        <h2 id="moments-title">Some moments are worth revisiting.</h2>
        <p className={styles.subtitle}>
          Find your past conversations by a keyword or how you felt.
        </p>
      </header>
      <div className={styles.stage}>
        <div
          className={styles.panel}
          role="region"
          aria-label="Journal search preview with sample entries"
        >
          <div className={styles.search}>
            <Search aria-hidden="true" />
            <label htmlFor="moments-search" className={styles.srOnly}>
              Search sample conversations
            </label>
            <input
              id="moments-search"
              type="text"
              value={query}
              onChange={(event) => setQuery(event.target.value)}
              placeholder="Friends"
              autoComplete="off"
            />
            {query && (
              <button
                type="button"
                aria-label="Clear search"
                onClick={() => setQuery("")}
              >
                <X size={20} />
              </button>
            )}
          </div>
          <div
            className={styles.filters}
            role="group"
            aria-label="Filter sample conversations by mood"
          >
            {moods.map((item) => {
              const Icon = item === "All" ? null : icons[item];
              return (
                <button
                  key={item}
                  type="button"
                  className={mood === item ? styles.selected : ""}
                  aria-pressed={mood === item}
                  onClick={() => setMood(item)}
                >
                  {Icon && (
                    <Icon aria-hidden="true" size={25} strokeWidth={1.6} />
                  )}
                  {item}
                </button>
              );
            })}
          </div>
          <p className={styles.srOnly} role="status">
            {filtered.length} sample{" "}
            {filtered.length === 1 ? "conversation" : "conversations"} found.
          </p>
          <ul className={styles.results}>
            {filtered.map((entry) => {
              const Icon = icons[entry.mood];
              return (
                <li key={entry.iso} className={styles.entry}>
                  <time dateTime={entry.iso}>{entry.date}</time>
                  <div className={styles.copy}>
                    <h3>{entry.title}</h3>
                    <p>{entry.text}</p>
                  </div>
                  <span className={styles.badge}>
                    <Icon size={21} strokeWidth={1.6} aria-hidden="true" />
                    {entry.mood}
                  </span>
                </li>
              );
            })}
          </ul>
          {filtered.length === 0 && (
            <div className={styles.empty}>
              <Search size={28} aria-hidden="true" />
              <p>No matching moments in this preview.</p>
              <button
                type="button"
                onClick={() => {
                  setQuery("");
                  setMood("All");
                }}
              >
                Show all sample moments
              </button>
            </div>
          )}
        </div>
      </div>
      <p className={styles.caption}>
        An interactive preview using example journal entries.
      </p>
    </section>
  );
}
