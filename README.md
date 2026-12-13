# Mindnest

Mindnest is a guided, voice-first journaling app. It asks five questions about your day, lets you speak or type your answers, and creates an editable journal entry with a suggested mood. You can sign in with Google to save entries and revisit them. The app also includes a separate AI chat experience.

## Features

- **Guided journal:** Daily starter questions, follow-up questions based on earlier answers, an editable review, and journal history.
- **Voice input and playback:** Groq transcription turns recorded answers into editable text. Question audio can be generated with Groq and cached in a private Vercel Blob store.
- **Accounts:** Better Auth supports anonymous sessions and Google sign-in. Saving a journal to an account makes it available in history.
- **AI chat:** A separate conversation interface backed by Google's Gemini model.

## Tech stack

Next.js 16 (App Router), React 19, TypeScript, Tailwind CSS 4, PostgreSQL on Neon, Drizzle ORM, Better Auth, Vercel Blob, the Vercel AI SDK, Google Gemini, and Groq.

## Run locally

### Prerequisites

- Node.js and [pnpm](https://pnpm.io/installation)
- A PostgreSQL database (the app uses Neon's serverless driver)
- Google OAuth web application credentials
- A Google AI API key for journal generation and chat
- A Groq API key for speech transcription and question audio
- A private Vercel Blob store for cached question audio

### Setup

1. Install dependencies:

   ```bash
   pnpm install
   ```

2. Copy `.env.example` to `.env.local` and set the database and authentication values. Add the remaining service keys shown below. Keep this file private.

   ```env
   DATABASE_URL=postgresql://user:password@host/database?sslmode=require
   BETTER_AUTH_SECRET=replace-with-a-random-secret-at-least-32-characters-long
   BETTER_AUTH_URL=http://localhost:3000
   GOOGLE_CLIENT_ID=your-google-oauth-client-id
   GOOGLE_CLIENT_SECRET=your-google-oauth-client-secret
   GOOGLE_GENERATIVE_AI_API_KEY=your-google-ai-api-key
   GROQ_API_KEY=your-groq-api-key
   BLOB_READ_WRITE_TOKEN=your-private-vercel-blob-token
   CRON_SECRET=your-random-cron-secret
   ```

   The Google OAuth client must allow `http://localhost:3000` as an origin and `http://localhost:3000/api/auth/callback/google` as a redirect URI. See [Google authentication setup](docs/google-auth-setup.md) for the full setup, including production URLs. `BETTER_AUTH_URL` is the app origin, without a path.

3. Apply the checked-in database migrations and seed the journal question bank:

   ```bash
   pnpm db:migrate
   pnpm db:seed:journal-questions
   ```

4. Start the app:

   ```bash
   pnpm dev
   ```

Open [http://localhost:3000](http://localhost:3000). The guided journal is at `/journal` and chat is at `/chat`.

### Google Analytics 4

The root layout loads Google Tag Manager container `GTM-N2HM3259` on every page. To send data to GA4, add a Google Analytics tag in that container using the web stream's measurement ID (`G-...`), then publish the container. Verify the deployed site with [Tag Assistant](https://tagassistant.google.com/). Keep journal text, chat messages, and other private content out of analytics tags and events.

`GROQ_API_KEY` powers transcription and generated question audio. The audio cache requires `BLOB_READ_WRITE_TOKEN` locally; in Vercel it can use the connected private Blob store's OIDC configuration. If voice generation is unavailable, the journal can still show questions as text. `CRON_SECRET` protects the daily question endpoint; set it wherever that endpoint runs.

## Common commands

| Command                          | Purpose                                   |
| -------------------------------- | ----------------------------------------- |
| `pnpm dev`                       | Start the development server              |
| `pnpm build`                     | Build for production                      |
| `pnpm start`                     | Serve a production build                  |
| `pnpm lint`                      | Run ESLint                                |
| `pnpm test`                      | Run Vitest once                           |
| `pnpm test:watch`                | Run Vitest in watch mode                  |
| `pnpm test:coverage`             | Run tests with coverage                   |
| `pnpm db:generate`               | Generate a migration after schema changes |
| `pnpm db:migrate`                | Apply migrations                          |
| `pnpm db:seed:journal-questions` | Seed the fixed journal question bank      |
| `pnpm db:studio`                 | Open Drizzle Studio                       |

## Deployment

The repository includes `vercel.json`, which schedules `GET /api/cron/journal-questions` daily at **00:00 UTC**. Configure the same server-side environment variables in the deployment, use the deployed origin for `BETTER_AUTH_URL`, register its Google OAuth callback, set `CRON_SECRET`, and connect a **private** Vercel Blob store. Apply database migrations and seed the question bank against the intended production database before using the journal.

The scheduled job chooses shared daily questions and prepares reusable audio. Personalized question audio is generated for each journal and stored privately. See [journal flow](docs/journal-flow.md) and [backend architecture](docs/journal-backend-architecture.md) for details.

## Project layout

| Path             | Contents                                           |
| ---------------- | -------------------------------------------------- |
| `src/app`        | Pages and API routes                               |
| `src/features`   | Journal, chat, authentication, and speech features |
| `src/components` | Shared UI components                               |
| `src/db`         | Database schema, client, and seed data             |
| `drizzle`        | Database migrations                                |
| `docs`           | Feature and setup notes                            |

Mindnest is a reflection tool, not a substitute for professional mental health care or emergency help.
