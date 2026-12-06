# Better Auth database migration

Migration `0011_fresh_infant_terrible.sql` adds the Better Auth tables and
extends the existing empty `users` table. It does not replace the users table
or alter the journal and conversation foreign-key definitions.

## Before applying

1. Confirm `.env.local` points to the intended Neon database.
2. Create a Neon branch or another recoverable backup.
3. Review `drizzle/0011_fresh_infant_terrible.sql`.
4. Confirm migration `0011` is not already recorded in the target database.
5. Confirm that the users table is empty:

```sql
SELECT COUNT(*) AS user_count FROM users;
```

`user_count` must be zero because this migration adds required `name` and
`email` columns without placeholder data or legacy backfill logic. Stop and
review the migration if the target database contains users.

## Apply manually

Run this only after reviewing the target database and backup:

```powershell
pnpm db:migrate
```

Do not use `db:push` for this production migration because it bypasses the
reviewed SQL migration workflow.

## Verify after applying

Confirm the four authentication tables exist:

```sql
SELECT table_name
FROM information_schema.tables
WHERE table_schema = 'public'
  AND table_name IN ('users', 'sessions', 'accounts', 'verifications')
ORDER BY table_name;
```

Confirm journals and conversations still have valid users:

```sql
SELECT COUNT(*) AS orphan_journals
FROM journals AS journal
LEFT JOIN users AS app_user ON app_user.id = journal.user_id
WHERE app_user.id IS NULL;

SELECT COUNT(*) AS orphan_conversations
FROM conversations AS conversation
LEFT JOIN users AS app_user ON app_user.id = conversation.user_id
WHERE app_user.id IS NULL;
```

Both orphan counts must be zero. Finally, start the application and request a
Google sign-in. A successful OAuth start writes a short-lived verification row;
a completed sign-in creates or links a user, account, and session.
