import { sql } from "drizzle-orm";
import {
  boolean,
  check,
  date,
  integer,
  pgEnum,
  pgTable,
  primaryKey,
  serial,
  smallint,
  text,
  timestamp,
  uniqueIndex,
  uuid,
} from "drizzle-orm/pg-core";

export const journalStatusEnum = pgEnum("journal_status", [
  "in_progress",
  "completed",
]);

export const journalQuestionCategoryEnum = pgEnum("journal_question_category", [
  "positive",
  "challenge",
  "reflection",
  "gratitude",
]);

export const users = pgTable("users", {
  id: uuid("id").primaryKey().defaultRandom(),
  createdAt: timestamp("created_at", { withTimezone: true })
    .notNull()
    .defaultNow(),
});

export const conversations = pgTable("conversations", {
  id: uuid("id").primaryKey().defaultRandom(),
  userId: uuid("user_id")
    .notNull()
    .references(() => users.id, { onDelete: "cascade" }),
  title: text("title").notNull(),
  status: text("status", { enum: ["active", "critical"] })
    .notNull()
    .default("active"),
  createdAt: timestamp("created_at", { withTimezone: true })
    .notNull()
    .defaultNow(),
  updatedAt: timestamp("updated_at", { withTimezone: true })
    .notNull()
    .defaultNow(),
});

export const messages = pgTable("messages", {
  id: uuid("id").primaryKey().defaultRandom(),
  conversationId: uuid("conversation_id")
    .notNull()
    .references(() => conversations.id, { onDelete: "cascade" }),
  role: text("role", { enum: ["user", "assistant", "system"] }).notNull(),
  content: text("content").notNull(),
  createdAt: timestamp("created_at", { withTimezone: true })
    .notNull()
    .defaultNow(),
  updatedAt: timestamp("updated_at", { withTimezone: true })
    .notNull()
    .defaultNow(),
});

export const journals = pgTable(
  "journals",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    userId: uuid("user_id")
      .notNull()
      .references(() => users.id, { onDelete: "cascade" }),
    journalDate: date("journal_date", { mode: "string" }).notNull(),
    summary: text("summary"),
    moodRating: smallint("mood_rating"),
    status: journalStatusEnum("status").notNull().default("in_progress"),
    createdAt: timestamp("created_at", { withTimezone: true })
      .notNull()
      .defaultNow(),
    updatedAt: timestamp("updated_at", { withTimezone: true })
      .notNull()
      .defaultNow()
      .$onUpdate(() => new Date()),
    completedAt: timestamp("completed_at", { withTimezone: true }),
  },
  (table) => [
    uniqueIndex("journals_user_date_idx").on(table.userId, table.journalDate),
    check(
      "journals_mood_rating_check",
      sql`${table.moodRating} between 1 and 5`,
    ),
  ],
);

export const journalAnswers = pgTable(
  "journal_answers",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    journalId: uuid("journal_id")
      .notNull()
      .references(() => journals.id, { onDelete: "cascade" }),
    questionNumber: smallint("question_number").notNull(),
    questionText: text("question_text").notNull(),
    answerText: text("answer_text"),
    createdAt: timestamp("created_at", { withTimezone: true })
      .notNull()
      .defaultNow(),
    updatedAt: timestamp("updated_at", { withTimezone: true })
      .notNull()
      .defaultNow()
      .$onUpdate(() => new Date()),
  },
  (table) => [
    uniqueIndex("journal_answers_number_idx").on(
      table.journalId,
      table.questionNumber,
    ),
    check(
      "journal_question_number_check",
      sql`${table.questionNumber} between 1 and 5`,
    ),
  ],
);

export const journalQuestionBank = pgTable("journal_question_bank", {
  id: serial("id").primaryKey(),
  question: text("question").notNull(),
  category: journalQuestionCategoryEnum("category").notNull(),
  isActive: boolean("is_active").notNull().default(true),
});

export const dailyJournalQuestions = pgTable(
  "daily_journal_questions",
  {
    date: date("date", { mode: "string" }).notNull(),
    questionOrder: smallint("question_order").notNull(),
    questionId: integer("question_id")
      .notNull()
      .references(() => journalQuestionBank.id, { onDelete: "restrict" }),
  },
  (table) => [
    primaryKey({
      name: "daily_journal_questions_pkey",
      columns: [table.date, table.questionOrder],
    }),
    uniqueIndex("daily_journal_questions_date_question_idx").on(
      table.date,
      table.questionId,
    ),
    check(
      "daily_journal_question_order_check",
      sql`${table.questionOrder} between 1 and 2`,
    ),
  ],
);

export const journalQuestionVoiceAssets = pgTable(
  "journal_question_voice_assets",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    scope: text("scope", { enum: ["shared", "journal"] }).notNull(),
    scopeId: text("scope_id").notNull(),
    textHash: text("text_hash").notNull(),
    provider: text("provider").notNull(),
    model: text("model").notNull(),
    voice: text("voice").notNull(),
    format: text("format").notNull(),
    contentType: text("content_type").notNull(),
    blobUrl: text("blob_url").notNull(),
    blobPathname: text("blob_pathname").notNull(),
    createdAt: timestamp("created_at", { withTimezone: true })
      .notNull()
      .defaultNow(),
    updatedAt: timestamp("updated_at", { withTimezone: true })
      .notNull()
      .defaultNow()
      .$onUpdate(() => new Date()),
  },
  (table) => [
    uniqueIndex("journal_question_voice_assets_cache_idx").on(
      table.scope,
      table.scopeId,
      table.textHash,
      table.provider,
      table.model,
      table.voice,
      table.format,
    ),
  ],
);

export type Journal = typeof journals.$inferSelect;
export type NewJournal = typeof journals.$inferInsert;
export type JournalAnswer = typeof journalAnswers.$inferSelect;
export type NewJournalAnswer = typeof journalAnswers.$inferInsert;
export type JournalQuestion = typeof journalQuestionBank.$inferSelect;
export type NewJournalQuestion = typeof journalQuestionBank.$inferInsert;
export type JournalQuestionCategory =
  (typeof journalQuestionCategoryEnum.enumValues)[number];
export type DailyJournalQuestion = typeof dailyJournalQuestions.$inferSelect;
export type NewDailyJournalQuestion = typeof dailyJournalQuestions.$inferInsert;
export type JournalQuestionVoiceAsset =
  typeof journalQuestionVoiceAssets.$inferSelect;
export type NewJournalQuestionVoiceAsset =
  typeof journalQuestionVoiceAssets.$inferInsert;
