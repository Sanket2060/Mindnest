import { mutationOptions } from "@tanstack/react-query";
import type {
  CompleteJournalInput,
  SubmitJournalAnswerInput,
} from "@/features/journal/validation";
import { JournalService } from "@/services/journal";

export const startOrResumeJournalMutation = () =>
  mutationOptions({
    mutationKey: ["journals", "start-or-resume"],
    mutationFn: () => JournalService.startOrResume(),
  });

export const submitJournalAnswerMutation = () =>
  mutationOptions({
    mutationKey: ["journals", "submit-answer"],
    mutationFn: ({
      journalId,
      input,
    }: {
      journalId: string;
      input: SubmitJournalAnswerInput;
    }) => JournalService.submitAnswer(journalId, input),
  });

export const completeJournalMutation = () =>
  mutationOptions({
    mutationKey: ["journals", "complete"],
    mutationFn: ({
      journalId,
      input,
    }: {
      journalId: string;
      input: CompleteJournalInput;
    }) => JournalService.complete(journalId, input),
  });
