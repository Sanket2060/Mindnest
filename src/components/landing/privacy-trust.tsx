import { EyeOff, LockKeyhole, ShieldCheck } from "lucide-react";
import styles from "./privacy-trust.module.css";

const features = [
  { label: "Private by default", Icon: LockKeyhole },
  { label: "Your journal is yours", Icon: ShieldCheck },
  { label: "No public sharing", Icon: EyeOff },
];

function PrivacyLock() {
  return (
    <svg
      className={styles.lock}
      viewBox="0 0 560 550"
      fill="none"
      aria-hidden="true"
    >
      <defs>
        <radialGradient id="privacy-halo">
          <stop stopColor="#e6f2e3" />
          <stop offset="1" stopColor="#edf5eb" stopOpacity=".45" />
        </radialGradient>
        <radialGradient id="privacy-ground">
          <stop stopColor="#7eaa79" stopOpacity=".38" />
          <stop offset="1" stopColor="#b6d4af" stopOpacity="0" />
        </radialGradient>
        <linearGradient
          id="privacy-shackle"
          x1="160"
          y1="100"
          x2="380"
          y2="295"
          gradientUnits="userSpaceOnUse"
        >
          <stop stopColor="#fafff9" />
          <stop offset=".28" stopColor="#b2d5b5" />
          <stop offset=".52" stopColor="#f6fff2" />
          <stop offset=".78" stopColor="#a3c9a6" />
          <stop offset="1" stopColor="#e7f9e8" />
        </linearGradient>
        <linearGradient
          id="privacy-body"
          x1="155"
          y1="252"
          x2="405"
          y2="455"
          gradientUnits="userSpaceOnUse"
        >
          <stop stopColor="#fafff8" />
          <stop offset=".32" stopColor="#d0ebcf" />
          <stop offset=".68" stopColor="#b6ddb4" />
          <stop offset="1" stopColor="#f4fff0" />
        </linearGradient>
        <linearGradient
          id="privacy-keyhole"
          x1="260"
          y1="300"
          x2="300"
          y2="390"
          gradientUnits="userSpaceOnUse"
        >
          <stop stopColor="#4d9c59" />
          <stop offset="1" stopColor="#7dc486" />
        </linearGradient>
        <filter
          id="privacy-soft-shadow"
          x="70"
          y="415"
          width="420"
          height="85"
          filterUnits="userSpaceOnUse"
          colorInterpolationFilters="sRGB"
        >
          <feGaussianBlur stdDeviation="13" />
        </filter>
      </defs>
      <circle cx="280" cy="274" r="244" fill="url(#privacy-halo)" />
      <ellipse
        cx="280"
        cy="454"
        rx="174"
        ry="17"
        fill="url(#privacy-ground)"
        filter="url(#privacy-soft-shadow)"
      />
      <path
        d="M194 281V190c0-49 38-88 86-88s86 39 86 88v91h-39v-91c0-27-21-48-47-48s-47 21-47 48v91h-39Z"
        fill="url(#privacy-shackle)"
        stroke="#b7d6bb"
        strokeWidth="2"
      />
      <path
        d="M205 268v-78c0-43 33-77 75-77s75 34 75 77v78"
        stroke="#fff"
        strokeOpacity=".75"
        strokeWidth="7"
      />
      <rect
        x="143"
        y="265"
        width="274"
        height="185"
        rx="42"
        fill="url(#privacy-body)"
        stroke="#cae4ca"
        strokeWidth="2"
      />
      <path
        d="M150 333v-27c0-19 15-34 34-34h192c19 0 34 15 34 34v27"
        stroke="#fff"
        strokeOpacity=".7"
        strokeWidth="6"
      />
      <path
        d="M151 407c0 19 16 35 35 35h187c20 0 36-16 36-35"
        stroke="#96c894"
        strokeOpacity=".55"
        strokeWidth="5"
      />
      <path
        d="M280 323c-13 0-23 10-23 23 0 8 4 15 10 19l-6 34h38l-6-34c6-4 10-11 10-19 0-13-10-23-23-23Z"
        fill="url(#privacy-keyhole)"
        stroke="#6bb575"
        strokeWidth="2"
      />
      <path
        d="M270 343c1-6 5-10 11-11"
        stroke="#d8f6d8"
        strokeWidth="4"
        strokeLinecap="round"
      />
    </svg>
  );
}

export function PrivacyTrust() {
  return (
    <section className={styles.section} aria-labelledby="privacy-title">
      <div className={styles.inner}>
        <div className={styles.copy}>
          <p className={styles.eyebrow}>Privacy &amp; Trust</p>
          <h2 id="privacy-title">Your thoughts stay personal.</h2>
          <p className={styles.description}>
            Mindnest is built to be a safe, private space for your personal
            reflections.
          </p>
          <ul className={styles.features}>
            {features.map(({ label, Icon }) => (
              <li key={label} className={styles.feature}>
                <Icon aria-hidden="true" strokeWidth={1.8} />
                <span>{label}</span>
              </li>
            ))}
          </ul>
        </div>
        <div className={styles.visual}>
          <PrivacyLock />
        </div>
      </div>
    </section>
  );
}
