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

The `/journal` page currently implements the welcome screen, the transition into question 1, and browser-provided live speech recognition. Adaptive question generation, spoken question playback, answer confirmation, persistence, summary generation, emotion suggestion, and resume behavior are future integration work.

## Daily question scheduling

- Vercel calls `GET /api/cron/journal-questions` every day at `00:00 UTC`.
- The deployment must define a strong `CRON_SECRET`; Vercel sends it as `Authorization: Bearer <CRON_SECRET>`.
- Each run selects two questions for the new current UTC calendar date.
- The selector is idempotent and chooses two active questions randomly from two different fixed categories.
- Question categories are constrained by a PostgreSQL enum: `positive`, `challenge`, `reflection`, and `gratitude`.
- A run fails without creating an incomplete selection when fewer than two active categories are available.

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
