// @vitest-environment jsdom

import { beforeEach, describe, expect, it } from "vitest";

import {
  clearPendingJournalSave,
  readPendingJournalSave,
  storePendingJournalSave,
} from "./pending-journal-save";

const JOURNAL_ID = "11111111-1111-1111-1111-111111111111";

describe("pending journal save", () => {
  beforeEach(() => {
    window.localStorage.clear();
    window.sessionStorage.clear();
  });

  it("keeps a pending final review in per-tab session storage", () => {
    storePendingJournalSave({
      journalId: JOURNAL_ID,
      input: { summary: "An edited summary.", moodRating: 4 },
    });

    expect(readPendingJournalSave(JOURNAL_ID)).toEqual({
      journalId: JOURNAL_ID,
      input: { summary: "An edited summary.", moodRating: 4 },
    });
    expect(window.localStorage).toHaveLength(0);
  });

  it("does not restore another journal or malformed content", () => {
    storePendingJournalSave({
      journalId: JOURNAL_ID,
      input: { summary: "An edited summary.", moodRating: 4 },
    });
    expect(
      readPendingJournalSave("22222222-2222-2222-2222-222222222222"),
    ).toBeNull();

    window.sessionStorage.setItem(
      "serenity:pending-journal-save",
      JSON.stringify({
        journalId: JOURNAL_ID,
        input: { summary: "", moodRating: 9 },
      }),
    );
    expect(readPendingJournalSave(JOURNAL_ID)).toBeNull();
  });

  it("removes the pending review after a successful save", () => {
    storePendingJournalSave({
      journalId: JOURNAL_ID,
      input: { summary: "An edited summary.", moodRating: 4 },
    });

    clearPendingJournalSave();

    expect(readPendingJournalSave(JOURNAL_ID)).toBeNull();
  });
});
