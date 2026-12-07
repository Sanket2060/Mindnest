This is a [Next.js](https://nextjs.org) project bootstrapped with [`create-next-app`](https://nextjs.org/docs/app/api-reference/cli/create-next-app).

## Getting Started

First, run the development server:

```bash
pnpm dev
```

Open [http://localhost:3000](http://localhost:3000) with your browser to see the result.

You can start editing the page by modifying `app/page.tsx`. The page auto-updates as you edit the file.

This project uses [`next/font`](https://nextjs.org/docs/app/building-your-application/optimizing/fonts) to automatically optimize and load [Geist](https://vercel.com/font), a new font family for Vercel.

## Learn More

To learn more about Next.js, take a look at the following resources:

- [Next.js Documentation](https://nextjs.org/docs) - learn about Next.js features and API.
- [Learn Next.js](https://nextjs.org/learn) - an interactive Next.js tutorial.

You can check out [the Next.js GitHub repository](https://github.com/vercel/next.js) - your feedback and contributions are welcome!

## Deploy on Vercel

The easiest way to deploy your Next.js app is to use the [Vercel Platform](https://vercel.com/new?utm_medium=default-template&filter=next.js&utm_source=create-next-app&utm_campaign=create-next-app-readme) from the creators of Next.js.

Check out our [Next.js deployment documentation](https://nextjs.org/docs/app/building-your-application/deploying) for more details.

## Journal question voices

Journal question audio is generated through the configured speech provider and
stored in a **private Vercel Blob store**. PostgreSQL stores only cache metadata
and Blob locations.

Required server configuration:

- `GROQ_API_KEY` for the current Groq Orpheus generator.
- `GROQ_TTS_VOICE` optionally selects an Orpheus voice (defaults to `autumn`).
- `GROQ_TTS_MODEL` optionally replaces the default Orpheus model.
- A private Vercel Blob store connected to the project. Local development uses
  `BLOB_READ_WRITE_TOKEN`; Vercel deployments can use the connected store's
  OIDC configuration.

After pulling the voice-cache schema, run:

```bash
pnpm db:migrate
```

The daily journal cron prepares shared audio for Q1, Q2, and fixed Q5. Adaptive
Q3 and Q4 audio is generated once after each personalized question is saved and
is stored under a journal-specific private scope.

## Conversation AI rate limits

The AI conversation endpoint is limited by validated Better Auth user ID. Guest
sessions can make 8 AI requests per minute, while registered accounts can make 30. Rejected requests return HTTP `429` with a `Retry-After` header and are not
saved as conversation messages.

The current fixed-window limiter is stored in application memory. It protects a
single development server or deployment instance, but limits are not shared
between multiple serverless instances and reset when an instance restarts.
Before relying on it for public multi-instance abuse protection, replace its
storage with a shared service such as Redis or a durable rate-limit provider.
