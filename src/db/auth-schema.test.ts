import { getTableConfig, type AnyPgColumn } from "drizzle-orm/pg-core";
import { describe, expect, it } from "vitest";

import {
  accounts,
  conversations,
  journals,
  sessions,
  users,
  verifications,
} from "./schema";

function expectUserForeignKey(
  table: Parameters<typeof getTableConfig>[0],
  userId: AnyPgColumn,
) {
  const [foreignKey] = getTableConfig(table).foreignKeys;
  const reference = foreignKey.reference();

  expect(reference.columns).toEqual([userId]);
  expect(reference.foreignColumns).toEqual([users.id]);
  expect(foreignKey.onDelete).toBe("cascade");
}

describe("Better Auth database schema", () => {
  it("marks anonymous users with a required false-by-default flag", () => {
    expect(users.isAnonymous.name).toBe("is_anonymous");
    expect(users.isAnonymous.getSQLType()).toBe("boolean");
    expect(users.isAnonymous.notNull).toBe(true);
    expect(users.isAnonymous.hasDefault).toBe(true);
    expect(users.isAnonymous.default).toBe(false);
  });

  it("uses UUID primary keys with database defaults for every auth table", () => {
    for (const id of [users.id, sessions.id, accounts.id, verifications.id]) {
      expect(id.getSQLType()).toBe("uuid");
      expect(id.primary).toBe(true);
      expect(id.notNull).toBe(true);
      expect(id.hasDefault).toBe(true);
    }
  });

  it("defines the required unique constraints and lookup indexes", () => {
    expect(users.email.isUnique).toBe(true);
    expect(sessions.token.isUnique).toBe(true);

    expect(
      getTableConfig(sessions).indexes.map((index) => index.config.name),
    ).toEqual(["sessions_user_id_idx"]);
    expect(
      getTableConfig(accounts).indexes.map((index) => index.config.name),
    ).toEqual(["accounts_user_id_idx"]);
    expect(
      getTableConfig(verifications).indexes.map((index) => index.config.name),
    ).toEqual(["verifications_identifier_idx"]);
  });

  it("links sessions and accounts to the existing users table", () => {
    expectUserForeignKey(sessions, sessions.userId);
    expectUserForeignKey(accounts, accounts.userId);
  });

  it("preserves existing journal and conversation user relationships", () => {
    expectUserForeignKey(journals, journals.userId);
    expectUserForeignKey(conversations, conversations.userId);
  });

  it("uses timezone-aware timestamps required by the authentication models", () => {
    for (const timestamp of [
      users.createdAt,
      users.updatedAt,
      sessions.createdAt,
      sessions.updatedAt,
      sessions.expiresAt,
      accounts.createdAt,
      accounts.updatedAt,
      verifications.createdAt,
      verifications.updatedAt,
      verifications.expiresAt,
    ]) {
      expect(timestamp.getSQLType()).toBe("timestamp with time zone");
      expect(timestamp.notNull).toBe(true);
    }
  });
});
