import { mutationOptions } from "@tanstack/react-query";
import { ensureJournalSession } from "@/features/auth/client/ensure-journal-session";
import type {
  CompleteJournalInput,
  SubmitJournalAnswerInput,
} from "@/features/journal/validation";
import { JournalApiError, JournalService } from "@/services/journal";

export const startOrResumeJournalMutation = () =>
  mutationOptions({
    mutationKey: ["journals", "start-or-resume"],
    mutationFn: async () => {
      try {
        await ensureJournalSession();
      } catch (cause) {
        throw new JournalApiError("Failed to initialize a journal session.", {
          code: "UNAUTHORIZED",
          cause,
        });
      }

      return JournalService.startOrResume();
    },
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

export const reviseJournalAnswerMutation = () =>
  mutationOptions({
    mutationKey: ["journals", "revise-answer"],
    mutationFn: ({
      journalId,
      input,
    }: {
      journalId: string;
      input: SubmitJournalAnswerInput;
    }) => JournalService.reviseAnswer(journalId, input),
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

export const prepareJournalAccountSaveMutation = () =>
  mutationOptions({
    mutationKey: ["journals", "prepare-account-save"],
    mutationFn: ({
      journalId,
      input,
    }: {
      journalId: string;
      input: CompleteJournalInput;
    }) => JournalService.prepareAccountSave(journalId, input),
  });
