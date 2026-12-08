"use client";

import type { MouseEvent } from "react";
import { ArrowUp } from "lucide-react";
import styles from "./site-footer.module.css";

export function BackToTop() {
  function scrollToTop(event: MouseEvent<HTMLAnchorElement>) {
    event.preventDefault();
    const reducedMotion = window.matchMedia(
      "(prefers-reduced-motion: reduce)",
    ).matches;
    window.scrollTo({
      top: 0,
      behavior: reducedMotion ? "auto" : "smooth",
    });
  }

  return (
    <a href="#top" className={styles.backToTop} onClick={scrollToTop}>
      Back to top <ArrowUp size={17} aria-hidden="true" />
    </a>
  );
}
