# TODO

## Journal AI follow-up questions

- Refine the journal AI prompt so generated questions stay focused on the person's day, experiences, thoughts, and feelings.
- Ensure the AI asks exactly one relevant journal question instead of answering the user, giving advice, or starting a general conversation.
- Prevent unrelated questions about random scientific, educational, trivia, or other off-topic subjects.
- Add tests covering relevant journal questions, attempts to answer the user, and unrelated generated topics.

## Journal safety detection

- Detect answers that indicate suicidal thoughts, self-harm, intent, planning, or immediate danger.
- Persist the safety state in the database so it is not lost after a refresh or a new request.
- Decide the required database fields or journal status before implementing the persistence behavior.
- Define whether question generation should stop when a journal is marked for safety concerns.
- Return a safe API response that the frontend can use to show appropriate crisis-support guidance.
- Add tests for detection, database persistence, duplicate submissions, and the behavior of an already-flagged journal.
