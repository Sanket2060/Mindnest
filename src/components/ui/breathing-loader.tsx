import styles from "./breathing-loader.module.css";

export function BreathingLoader({ active = true }: { active?: boolean }) {
  return (
    <div
      className={`${styles.screen} ${active ? "" : styles.exiting}`}
      role={active ? "status" : undefined}
      aria-live={active ? "polite" : undefined}
      aria-label={active ? "Preparing your space" : undefined}
      aria-hidden={!active || undefined}
    >
      <div className={styles.wordmark} aria-hidden="true">
        mindnest<span>.</span>
      </div>

      <div className={styles.orbPosition} aria-hidden="true">
        <div className={styles.ring} />
        <div className={styles.orb} />
      </div>

      <div className={styles.message}>
        <p className={styles.heading}>A moment for yourself.</p>
        <p className={styles.detail}>Preparing your space...</p>
      </div>

      <p className={styles.signoff}>A little reflection changes everything.</p>
    </div>
  );
}
