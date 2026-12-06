import { readFileSync } from "node:fs";

import { describe, expect, it } from "vitest";

const migration = readFileSync(
  new URL("../../drizzle/0011_fresh_infant_terrible.sql", import.meta.url),
  "utf8",
);
const anonymousMigration = readFileSync(
  new URL("../../drizzle/0012_nostalgic_wrecker.sql", import.meta.url),
  "utf8",
);

describe("Better Auth database migration", () => {
  it("does not contain destructive table or data operations", () => {
    expect(migration).not.toMatch(/^\s*(?:DROP|DELETE|TRUNCATE)\b/im);
  });

  it("adds required profile fields without legacy data backfills", () => {
    expect(migration).not.toMatch(
      /ALTER TABLE \"users\" (?:ALTER|DROP) COLUMN \"id\"/i,
    );
    expect(migration).toContain(
      'ALTER TABLE "users" ADD COLUMN "name" text NOT NULL',
    );
    expect(migration).toContain(
      'ALTER TABLE "users" ADD COLUMN "email" text NOT NULL',
    );
    expect(migration).not.toMatch(/^\s*UPDATE\s+\"users\"/im);
  });

  it("adds account and session foreign keys without changing journal relationships", () => {
    expect(migration).toContain(
      'ALTER TABLE "accounts" ADD CONSTRAINT "accounts_user_id_users_id_fk"',
    );
    expect(migration).toContain(
      'ALTER TABLE "sessions" ADD CONSTRAINT "sessions_user_id_users_id_fk"',
    );
    expect(migration).not.toMatch(/ALTER TABLE \"journals\"/i);
    expect(migration).not.toMatch(/ALTER TABLE \"conversations\"/i);
  });
});

describe("Better Auth anonymous-user migration", () => {
  it("adds only the required false-by-default anonymous marker", () => {
    expect(anonymousMigration.trim()).toBe(
      'ALTER TABLE "users" ADD COLUMN "is_anonymous" boolean DEFAULT false NOT NULL;',
    );
  });

  it("preserves existing rows, IDs, relationships, and authentication tables", () => {
    expect(anonymousMigration).not.toMatch(
      /^\s*(?:DROP|DELETE|TRUNCATE|UPDATE)\b/im,
    );
    expect(anonymousMigration).not.toMatch(
      /ALTER TABLE "(?:journals|conversations|sessions|accounts)"/i,
    );
    expect(anonymousMigration).not.toMatch(
      /ALTER TABLE "users" (?:ALTER|DROP) COLUMN "id"/i,
    );
  });
});
