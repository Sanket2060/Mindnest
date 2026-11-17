export const JOURNAL_QUESTION_COUNT = 5 as const;

export const TEMPORARY_CURRENT_USER_ID = "00000000-0000-0000-0000-000000000000";

export const JOURNAL_QUESTION_NUMBERS = [1, 2, 3, 4, 5] as const;

export const FINAL_JOURNAL_QUESTION =
  "Is there anything else you'd like to reflect on?";

export const JOURNAL_MOOD_LABELS = {
  1: "very_sad",
  2: "sad",
  3: "neutral",
  4: "happy",
  5: "very_happy",
} as const;

export type JournalQuestionNumber = (typeof JOURNAL_QUESTION_NUMBERS)[number];

export type JournalMoodRating = keyof typeof JOURNAL_MOOD_LABELS;

export function isJournalQuestionNumber(
  value: number,
): value is JournalQuestionNumber {
  return JOURNAL_QUESTION_NUMBERS.includes(value as JournalQuestionNumber);
}

export function isJournalMoodRating(value: number): value is JournalMoodRating {
  return value in JOURNAL_MOOD_LABELS;
}
