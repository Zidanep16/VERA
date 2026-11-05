# VERA Database

MySQL 8 · database name **`vera`** · port 3306. Hibernate only *validates* the schema
(`ddl-auto=validate`), so the tables must exist exactly as these scripts create them.

## Files (and the order to use them)

| File | What it is |
|---|---|
| `vera_backup.sql` | **Full schema for a NEW, EMPTY database.** Contains `DROP TABLE IF EXISTS` - it erases tables it re-creates. Already includes the verification columns and the SOS foreign keys. |
| `migration_add_verification_columns.sql` (001) | Adds `users.id_document_url`, `users.selfie_url`. Re-runnable. |
| `migration_002_verification_workflow.sql` (002) | Adds `verification_status`, `verification_submitted_at`, `verification_reviewed_at`, `verification_reviewed_by` (FK → users.id), `verification_rejection_reason`, then fills `verification_status` from existing data. **Never auto-approves** an old account unless BOTH `is_verified` and `is_female_verified` are 1; inconsistent rows are reset to unverified, backed up in `users_verification_backup_002`, and reported. Re-runnable. |
| `sample_data.sql` | Local test users/rides. **Local only** - every account shares a publicly known test password. |
| `migration_003_sos_alert_foreign_keys.sql` (003) | Adds the missing foreign keys `sos_alerts.user_id → users.id` and `sos_alerts.ride_id → rides.id`. Any alert pointing at a deleted user or ride is copied to `sos_alerts_orphans_003` first. Re-runnable. |
| `make_admin_and_approve_test_users.sql` | Turns one account into ADMIN / approves test accounts. |
| `backup.bat` / `restore.bat` | System backup and restore (see **Backup and restore** below). |
| `EER_Diagram.pdf` | Original ER diagram (before the verification columns). |
| `EER_Diagram_current.pdf` / `.png` | Current ER diagram, generated from `vera_backup.sql`: all 7 tables, the verification columns and every foreign key. |

## A) Brand-new database
1. In MySQL Workbench: `CREATE DATABASE vera CHARACTER SET utf8mb4;`
2. `USE vera;` then run `vera_backup.sql`.
3. *(optional)* run `sample_data.sql`.
4. No migration needed.

## B) Database you already have (already contains data) - do NOT run `vera_backup.sql`
Run in this order, once each (they are safe to repeat):
1. `migration_add_verification_columns.sql`
2. `migration_002_verification_workflow.sql`
3. `migration_003_sos_alert_foreign_keys.sql`

On Railway the database is usually called `railway`, not `vera`: change the `USE vera;` line at the top of each script before running it there.

Existing rows are kept. Afterwards: users become `VERIFIED` only when **both** `is_verified = 1` and
`is_female_verified = 1`. A record where only one flag is set is inconsistent: both flags are reset to 0 (the original
values are saved once in `users_verification_backup_002` and printed by the script) and the user must be re-reviewed.
Users who uploaded both photos but are not verified become `PENDING` (they show up in the admin queue); everyone else
is `NOT_SUBMITTED`. ONLINE drivers who are not fully verified are set OFFLINE.
Tip: take a dump of your database first, and run the script against a copy if you can.
Photo files uploaded by the earlier version (stored as `/uploads/verification/<file>`) still work: they are
served through the new protected endpoint if the files are still in `backend/uploads/verification/`.

## Backup and restore

`backup.bat` backs up the whole system's data in one step:

1. the MySQL database, with `mysqldump`, into `database/backups/vera_<date>_<time>.sql`;
2. the uploaded ID and selfie photos (`backend/uploads`, local runs only) into `database/backups/uploads_<date>_<time>/`.

The code is backed up on GitHub. `database/backups/` is git-ignored because backups contain personal data.

```
database\backup.bat                                    (local: localhost, port 3306, user root, database vera)
database\backup.bat HOST PORT USER DATABASE            (e.g. the Railway MySQL details)
database\restore.bat database\backups\vera_<...>.sql   (restores into a separate copy, vera_restore)
```

Both scripts ask for the MySQL password and never store it. `restore.bat` restores into `vera_restore` by default, so a test restore never touches the real data; restoring over `vera` asks you to type YES first. To prove a backup works: run `backup.bat`, run `restore.bat` on the new file, then compare `SELECT COUNT(*) FROM vera.rides;` with `SELECT COUNT(*) FROM vera_restore.rides;`.

`mysqldump` and `mysql` come with MySQL Server. If they are not on the PATH, the scripts look in `C:\Program Files\MySQL\MySQL Server 8.0\bin` and `8.4\bin`.

## Check it worked
```sql
SELECT email, role, is_verified, verification_status FROM users;
DESCRIBE users;   -- should list the verification_* columns
```

Never commit real database passwords. The connection details are configured locally (see `backend/README.md`).
