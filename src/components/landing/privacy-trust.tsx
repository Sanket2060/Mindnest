import { Database, EyeOff, UserRound } from "lucide-react";
import styles from "./privacy-trust.module.css";

const features = [
  {
    title: "Private by default",
    description: "Your journals are only visible to you.",
    Icon: EyeOff,
  },
  {
    title: "Secure & encrypted",
    description: "Your data is protected with industry-standard security.",
    Icon: Database,
  },
  {
    title: "You’re in control",
    description: "Access, export, or delete your data anytime.",
    Icon: UserRound,
  },
];

function PrivacyShield() {
  return (
    <svg
      className={styles.shield}
      viewBox="0 0 520 470"
      fill="none"
      aria-hidden="true"
    >
      <defs>
        <linearGradient
          id="privacy-glass"
          x1="120"
          y1="60"
          x2="390"
          y2="390"
          gradientUnits="userSpaceOnUse"
        >
          <stop stopColor="#fff" stopOpacity=".95" />
          <stop offset=".5" stopColor="#e2efdf" stopOpacity=".75" />
          <stop offset="1" stopColor="#d7eacb" stopOpacity=".9" />
        </linearGradient>
        <radialGradient id="privacy-glow">
          <stop stopColor="#fbfff5" />
          <stop offset="1" stopColor="#f5faef" stopOpacity="0" />
        </radialGradient>
        <linearGradient id="privacy-leaf" x1="0" y1="0" x2="1" y2="1">
          <stop stopColor="#b8d69a" />
          <stop offset="1" stopColor="#658f52" />
        </linearGradient>
        <linearGradient
          id="privacy-lock"
          x1="219"
          y1="171"
          x2="300"
          y2="288"
          gradientUnits="userSpaceOnUse"
        >
          <stop stopColor="#5b9143" />
          <stop offset="1" stopColor="#376c30" />
        </linearGradient>
        <radialGradient id="privacy-shadow">
          <stop stopColor="#96b58a" stopOpacity=".45" />
          <stop offset="1" stopColor="#96b58a" stopOpacity="0" />
        </radialGradient>
      </defs>
      <ellipse cx="265" cy="417" rx="191" ry="28" fill="url(#privacy-shadow)" />
      <g stroke="#719b60" strokeWidth="2">
        <path d="M220 400C145 382 100 357 70 307" />
        <path
          d="M152 374C113 343 77 349 43 365C78 387 117 387 152 374Z"
          fill="url(#privacy-leaf)"
          stroke="none"
        />
        <path
          d="M101 343C101 303 77 278 37 266C44 308 68 333 101 343Z"
          fill="url(#privacy-leaf)"
          stroke="none"
        />
        <path
          d="M163 380C164 349 147 331 137 315C125 347 139 365 163 380Z"
          fill="url(#privacy-leaf)"
          stroke="none"
        />
        <path d="M393 385C426 356 435 330 452 305" />
        <path
          d="M438 330C437 299 454 284 483 280C477 304 460 321 438 330Z"
          fill="url(#privacy-leaf)"
          stroke="none"
        />
        <path
          d="M426 349C448 330 458 337 472 346C456 358 442 357 426 349Z"
          fill="url(#privacy-leaf)"
          stroke="none"
        />
        <path
          d="M413 364C401 349 401 335 409 326C422 338 421 352 413 364Z"
          fill="url(#privacy-leaf)"
          stroke="none"
        />
      </g>
      <path
        d="M263 46C309 79 356 93 414 107C428 111 434 122 434 137C438 286 379 376 272 419C266 421 259 420 253 417C145 374 94 281 98 136C98 120 106 109 121 106C179 93 223 75 252 48C256 44 260 44 263 46Z"
        fill="#cee2ce"
        opacity=".5"
        transform="translate(4 0)"
      />
      <path
        d="M263 46C309 79 356 93 414 107C428 111 434 122 434 137C438 286 379 376 272 419C266 421 259 420 253 417C145 374 94 281 98 136C98 120 106 109 121 106C179 93 223 75 252 48C256 44 260 44 263 46Z"
        fill="url(#privacy-glass)"
        stroke="#cbdFca"
        strokeWidth="2"
      />
      <path
        d="M259 54C308 90 354 103 410 115C422 118 427 128 427 141C429 282 375 369 267 412C263 414 258 413 254 411C151 369 101 279 105 139C105 126 112 116 124 113C181 101 224 81 259 54Z"
        stroke="white"
        strokeWidth="3"
        strokeOpacity=".85"
      />
      <path
        d="M266 74C309 105 350 118 396 128C407 130 413 137 413 150C412 275 364 349 270 392C265 394 260 394 256 392C163 351 119 275 121 150C121 138 126 131 139 128C186 118 227 99 255 76C259 73 263 72 266 74Z"
        fill="url(#privacy-glow)"
        stroke="white"
        strokeOpacity=".65"
        strokeWidth="1.5"
      />
      <path
        d="M238 217V192C238 156 287 156 287 192V217"
        stroke="#3c7134"
        strokeWidth="10"
        strokeLinecap="round"
      />
      <path
        d="M238 215V192C238 159 286 159 286 192V215"
        stroke="#6c9958"
        strokeWidth="3"
        strokeLinecap="round"
        opacity=".5"
      />
      <rect
        x="220"
        y="207"
        width="86"
        height="71"
        rx="17"
        fill="url(#privacy-lock)"
        stroke="#3c6f34"
      />
      <circle cx="263" cy="235" r="11" fill="#f8fcf2" />
      <rect x="258" y="237" width="10" height="23" rx="5" fill="#f8fcf2" />
    </svg>
  );
}

export function PrivacyTrust() {
  return (
    <section className={styles.section} aria-labelledby="privacy-title">
      <div className={styles.inner}>
        <div className={styles.intro}>
          <header className={styles.copy}>
            <p className={styles.eyebrow}>
              <span />
              Privacy &amp; Trust
              <span />
            </p>
            <h2 id="privacy-title">
              Your thoughts stay
              <br /> with you.
            </h2>
            <p className={styles.description}>
              Mindnest is a private space for your most personal thoughts, built
              with privacy and trust at its core.
            </p>
          </header>
          <PrivacyShield />
        </div>
        <ul className={styles.features}>
          {features.map(({ title, description, Icon }) => (
            <li key={title} className={styles.feature}>
              <span className={styles.icon}>
                <Icon size={35} strokeWidth={1.5} aria-hidden="true" />
              </span>
              <div>
                <h3>{title}</h3>
                <p>{description}</p>
              </div>
            </li>
          ))}
        </ul>
      </div>
    </section>
  );
}
