"use client";

import { useCallback, useState } from "react";
import { useQuery } from "@tanstack/react-query";

import { JournalService, toJournalApiError } from "@/services/journal";

export function useJournalHistory(enabled: boolean) {
  const [selectedJournalId, setSelectedJournalId] = useState<string | null>(
    null,
  );
  const historyQuery = useQuery({
    queryKey: ["journals", "history"],
    queryFn: () => JournalService.listHistory(),
    enabled,
    staleTime: 30_000,
  });
  const selectedJournalQuery = useQuery({
    queryKey: ["journals", "history", selectedJournalId],
    queryFn: () => JournalService.getCompleted(selectedJournalId!),
    enabled: enabled && selectedJournalId !== null,
  });

  const selectJournal = useCallback((journalId: string) => {
    setSelectedJournalId(journalId);
  }, []);

  const clearSelection = useCallback(() => {
    setSelectedJournalId(null);
  }, []);

  return {
    history: historyQuery.data?.history ?? [],
    isLoadingHistory: historyQuery.isPending && enabled,
    historyError: historyQuery.error
      ? toJournalApiError(historyQuery.error)
      : null,
    retryHistory: historyQuery.refetch,
    refreshHistory: historyQuery.refetch,
    selectedJournalId,
    selectedJournal: selectedJournalQuery.data ?? null,
    isLoadingSelectedJournal:
      selectedJournalQuery.isPending && selectedJournalId !== null,
    selectedJournalError: selectedJournalQuery.error
      ? toJournalApiError(selectedJournalQuery.error)
      : null,
    retrySelectedJournal: selectedJournalQuery.refetch,
    selectJournal,
    clearSelection,
  };
}
