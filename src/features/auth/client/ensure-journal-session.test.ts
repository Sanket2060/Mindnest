// @vitest-environment jsdom

import { describe, expect, it } from "vitest";
import {
  ensureAppSession,
  SessionInitializationError,
} from "./ensure-app-session";
import {
  ensureJournalSession,
  JournalSessionInitializationError,
} from "./ensure-journal-session";

describe("ensureJournalSession compatibility exports", () => {
  it("uses the shared application session initializer", () => {
    expect(ensureJournalSession).toBe(ensureAppSession);
  });

  it("keeps the journal error export compatible", () => {
    expect(JournalSessionInitializationError).toBe(SessionInitializationError);
  });
});
