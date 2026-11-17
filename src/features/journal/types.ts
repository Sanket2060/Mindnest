import type {
  Journal,
  JournalAnswer,
  JournalQuestionCategory,
} from "@/db/schema";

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

export type DailyQuestionWithProgress = SelectedDailyQuestion & {
  answer: JournalAnswer | null;
};

export type JournalStartResult = {
  resumed: boolean;
  journal: Journal;
  questions: DailyQuestionWithProgress[];
  progress: {
    answeredCount: number;
    totalQuestions: number;
  };
};
