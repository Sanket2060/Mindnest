# Journal experience flow

## Purpose

The journal is a guided daily reflection that is independent from AI Chat. A session asks approximately five adaptive questions, captures each spoken or typed answer, and produces an editable summary at the end.

## User journey

### 1. Welcome — "Let's begin"

- Open with: "How was your day? Let's take a moment to reflect."
- Explain that the session contains around five questions and takes only a few minutes.
- Avoid countdown language or anything that creates pressure.
- Begin only after the user selects **Start journaling**.

### 2. Guided questions

For questions 1–5:

1. Display the question as text.
2. Speak the question aloud.
3. Let the user answer by voice, with live speech-to-text transcription.
4. Keep the transcript editable so recognition mistakes can be corrected.
5. Store the generated question and the confirmed answer.
6. Give the previous answers to the AI as context for selecting the next question.

Each new question should feel related to what the user has already shared rather than like a fixed questionnaire. The interface may show an approximate position such as "Question 2 of about 5," but should not pressure the user to finish quickly.

### 3. Processing between questions

After an answer is confirmed, the system:

- saves the answer to the current journal;
- reads the answers already provided in that journal;
- generates the next context-aware question;
- stores that question before presenting it, so an interrupted session can resume.

The UI should communicate this briefly and calmly without exposing technical implementation details.

### 4. Journal summary

After five answered questions:

1. Generate a concise journal summary from the session.
2. Suggest a mood rating from 1 (very sad) to 5 (very happy).
3. Let the user edit the summary and mood rating.
4. Save the final summary and mark the journal as completed in one transaction.

## Persistence rules

- Journals and AI Chat remain completely independent.
- Create a journal only when the user starts a session.
- Allow no more than one journal per user per UTC calendar date.
- Calculate the journal date from UTC consistently across the cron and journal APIs.
- Store a question before its answer so unfinished sessions can resume safely.
- Keep an unfinished journal associated with its original date when resumed later.
- Mark a journal completed only when all five answers and the final summary have been saved successfully.

## Current implementation boundary

The backend workflow is implemented from journal start through final completion. It persists every question and answer, generates Q3 and Q4, creates the review after Q5, and supports final summary and mood editing before completion.

The `/journal` page still needs to be connected to these HTTP endpoints. Spoken question playback and frontend resume/review rendering remain frontend integration work.

## Daily question scheduling

- Vercel calls `GET /api/cron/journal-questions` every day at `00:00 UTC`.
- The deployment must define a strong `CRON_SECRET`; Vercel sends it as `Authorization: Bearer <CRON_SECRET>`.
- Each run selects two questions for the new current UTC calendar date.
- The selector is idempotent and chooses two active questions randomly from two different fixed categories.
- Question categories are constrained by a PostgreSQL enum: `positive`, `challenge`, `reflection`, and `gratitude`.
- A run fails without creating an incomplete selection when fewer than two active categories are available.
- After selecting the questions, the cron ensures that Q1, Q2, and the fixed Q5
  have reusable voice assets in private Vercel Blob storage. Voice preparation
  is non-fatal so a temporary speech-provider failure does not prevent journaling.

## Question voice storage

- Shared Q1/Q2 bank questions and fixed Q5 use a content-addressed global cache.
- Personalized Q3/Q4 use a journal-specific private cache because their wording
  may reflect a person's answers.
- PostgreSQL stores the provider, model, voice, format, text hash, scope, and Blob
  location; it does not store audio bytes.
- The browser reads audio through an authorized journal route and never receives
  direct access to the private Blob store.
- A missing asset is generated on demand and then reused across refreshes and
  replays. Changing the provider, model, voice, format, or question text produces
  a new cache identity.

## Starting or resuming a journal

- `POST /api/journals/start` starts or resumes the current user's journal for the current UTC date.
- The `(user_id, journal_date)` database constraint guarantees one journal per user per day, including during concurrent requests.
- The endpoint ensures the day's two questions exist, creates the journal only when needed, and copies Q1/Q2 into `journal_answers` before returning them.
- Its workflow snapshot includes the persisted questions and answers, the current stage and question, and progress out of five questions.
- A new journal returns `201`; a resumed journal returns `200`.
- Until authentication is added, the endpoint uses the same temporary user UUID as the existing chat API.

## Submitting answers

- `POST /api/journals/:id/answers` stores one answer at a time.
- The current implementation accepts Q1 through Q5 in order and saves each answer once.
- Submitting Q2 generates a context-aware Q3 from Q1 and Q2 with Gemini, stores Q3, and returns it as the current question.
- Submitting Q3 generates a context-aware Q4 from Q1 through Q3 with Gemini, stores Q4, and returns it as the current question.
- Submitting Q4 stores the fixed closing Q5 and returns it without making an AI call.
- Submitting Q5 generates an editable first-person summary and a suggested mood rating from Q1 through Q5, then stores both while leaving the journal `in_progress` for review.
- Identical retries are idempotent. If an answer was saved but AI generation failed, retrying that answer safely attempts the missing question generation again.
- Attempts to change an answer after advancing return `409`.
- The unique journal/question-number constraint prevents concurrent submissions from storing duplicate workflow-question rows.
- A generated review survives refreshes. Only the explicit final Save action may edit the review and mark the journal as `completed`.

## Completing a journal

- `POST /api/journals/:id/complete` accepts the user's final edited `summary` and `moodRating`.
- Completion requires the generated review draft and all five persisted answers.
- The final summary, mood, `completed` status, and completion timestamp are written atomically.
- An identical retry returns the completed journal; attempts to change an already completed journal return `409`.

## Final state-machine contract

| Current action  | Required persisted state       | Result                                                        | AI call         |
| --------------- | ------------------------------ | ------------------------------------------------------------- | --------------- |
| Start or resume | Current user's UTC-day journal | Returns Q1 or the first unanswered question                   | No              |
| Answer Q1       | Q1 exists                      | Saves Q1 and returns Q2                                       | No              |
| Answer Q2       | Q1 is answered                 | Saves Q2, stores Q3, and returns Q3                           | Generate Q3     |
| Answer Q3       | Q1–Q2 are answered             | Saves Q3, stores Q4, and returns Q4                           | Generate Q4     |
| Answer Q4       | Q1–Q3 are answered             | Saves Q4, stores fixed Q5, and returns Q5                     | No              |
| Answer Q5       | Q1–Q4 are answered             | Saves Q5, stores summary and mood draft, and returns `review` | Generate review |
| Complete        | Q1–Q5 and review draft exist   | Atomically saves edits and returns `completed`                | No              |

The workflow makes exactly three AI calls during a successful journal: after Q2, after Q3, and after Q5. It does not use WebSockets; ordinary HTTP requests are sufficient because each answer is submitted separately.

### Persistence and retry rules

- Each question is stored in `journal_answers` before it is returned, so Q1–Q5 and their answers survive refreshes.
- A question cannot be answered until every earlier question has an answer.
- Once the workflow advances, an earlier answer is locked. Repeating the identical answer is treated as a safe retry; sending different text returns `409`.
- If an AI call fails after an answer is saved, repeating the identical submission retries only the missing generation step.
- Existing generated questions and review drafts are reused, preventing successful retries from making extra AI calls.
- The generated summary and mood remain editable while the journal is in `review`. Final completion locks the accepted values.

## HTTP API contracts

| Endpoint                          | Success response                                            |
| --------------------------------- | ----------------------------------------------------------- |
| `GET /api/cron/journal-questions` | Daily question selection, `200`                             |
| `POST /api/journals/start`        | Workflow snapshot, `201` when created or `200` when resumed |
| `POST /api/journals/:id/answers`  | Updated workflow snapshot, `200`                            |
| `POST /api/journals/:id/complete` | Completed workflow snapshot, `200`                          |

All journal API errors use one shape:

```json
{
  "error": {
    "code": "JOURNAL_CONFLICT",
    "message": "Human-readable explanation.",
    "details": {}
  }
}
```

`details` is optional and is currently included for request-validation failures. Stable error codes are:

- `INVALID_REQUEST`
- `USER_NOT_FOUND`
- `JOURNAL_NOT_FOUND`
- `JOURNAL_CONFLICT`
- `DAILY_QUESTIONS_UNAVAILABLE`
- `UNAUTHORIZED`
- `RATE_LIMITED`
- `CRON_NOT_CONFIGURED`
- `INTERNAL_ERROR`

## Authentication and ownership boundary

Journal user IDs come only from Better Auth sessions validated on the server. The
client never chooses or sends an ownership user ID. Anonymous and registered
sessions may start journals, submit answers, request owned question audio, and
use speech transcription. Permanent completion requires a registered account.

Services and repositories continue to scope journal reads and writes by both
`journalId` and the validated session `userId`. A journal ID supplied in a URL
does not grant access to another user's journal. There is currently no journal
history API; any future history endpoint must require a registered session and
query only that session user's journals.

## Rate limiting and deployment limitation

Anonymous sign-in and resource-intensive journal operations are rate limited.
The protected operations include adaptive answer processing, Groq
transcription, question speech generation, and question-voice generation.
Rate-limit responses use HTTP `429` and include a `Retry-After` header.

The current counters are stored in application-process memory. This provides
useful burst protection for local development and a small Hobby deployment, but
it is **not a global or durable limit on Vercel serverless infrastructure**:

- each running instance has its own counters;
- counters reset during cold starts, deployments, or instance recycling; and
- requests distributed across multiple instances may exceed the configured
  per-instance limit.

Do not treat the current limiter as a strict security, billing, or provider-cost
boundary. Before higher traffic or multi-instance production use, move Better
Auth rate limiting to database, secondary, or custom atomic storage and replace
the journal limiter with a shared atomic store such as managed Redis or a
database-backed counter. See the
[Better Auth rate-limit documentation](https://better-auth.com/docs/concepts/rate-limit)
for supported shared-storage options.
