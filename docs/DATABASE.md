# Database

PostgreSQL 14 or newer. SQL files in `apps/api/migrations` run in order at start-up (or with `npm run migrate`), once each, inside a transaction and behind a lock. To change the schema add `002_….sql`; never edit an applied file.

| Table | Purpose |
|---|---|
| `users` | Account, scrypt hash, role, disabled flag, leaderboard opt-in, `token_version` |
| `sessions` | Hashed refresh tokens grouped in families |
| `reset_codes` | One hashed code per user, 30 minutes, 5 attempts |
| `deletion_requests` | Account deletion requests: number, status, how the owner was verified. The email is erased when the request closes; the rest is kept one year |
| `user_data` | One JSON document per user plus a version number |
| `quiz_results`, `quiz_points` | Server-graded results; points once per question per day |
| `content` | Questions, topics, challenges, articles, announcements, images, reciters, translations; key `(kind, id)`, `data` validated by `schemas.ts` |
| `media` | Uploaded images, 3 MB at most |
| `settings` | Ad settings, disabled by default |
| `usage_daily` | Screen counts per day, no identifiers |
| `app_errors` | Grouped errors, deleted after 90 days |
| `audit_log` | Append-only record of administrative actions |

Deleting a user cascades to sessions, codes, synced data, results and points. The audit log keeps the account's id and administrators' emails, not ordinary users' emails.

The Quran, tafsir and adhkar are deliberately **not** in the database: they ship sealed inside the app.

**Backups.** `pg_dump --format=custom "$DATABASE_URL" > wirdan.dump`, restore with `pg_restore --clean --if-exists -d "$DATABASE_URL" wirdan.dump`. Schedule it, and test a restore, before inviting users.
