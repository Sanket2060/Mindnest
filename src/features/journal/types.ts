import type { Journal, JournalQuestionCategory } from "@/db/schema";
import type {
  JournalMoodRating,
  JournalQuestionNumber,
} from "@/features/journal/constants";

export type JournalWorkflowStage = "answering" | "review" | "completed";

export type JournalWorkflowQuestion = {
  number: JournalQuestionNumber;
  questionText: string;
  answerText: string | null;
};

export type JournalWorkflowSnapshot = {
  stage: JournalWorkflowStage;
  journal: {
    id: string;
    journalDate: string;
    status: Journal["status"];
    summary: string | null;
    moodRating: JournalMoodRating | null;
  };
  questions: JournalWorkflowQuestion[];
  currentQuestion: JournalWorkflowQuestion | null;
  progress: {
    answeredCount: number;
    totalQuestions: 5;
  };
};

export type JournalWorkflowStartResult = JournalWorkflowSnapshot & {
  resumed: boolean;
};

export type JournalHistoryItem = {
  id: string;
  journalDate: string;
  summary: string;
  moodRating: JournalMoodRating;
  completedAt: string;
};

export type GeneratedJournalReview = {
  summary: string;
  moodRating: JournalMoodRating;
};

export type SelectedDailyQuestion = {
  order: number;
  id: number;
  question: string;
  category: JournalQuestionCategory;
};

export type DailyQuestionSelectionResult = {
  date: string;
  created: boolean;
  questions: SelectedDailyQuestion[];
};
