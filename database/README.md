# VERA Database

MySQL 8 · database name **`vera`** · port 3306. Hibernate only *validates* the schema
(`ddl-auto=validate`), so the tables must exist exactly as these scripts create them.

## Files (and the order to use them)

| File | What it is |
|---|---|
| `vera_backup.sql` | **Full schema for a NEW, EMPTY database.** Contains `DROP TABLE IF EXISTS` - it erases tables it re-creates. Already includes the verification columns. |
| `migration_add_verification_columns.sql` (001) | Adds `users.id_document_url`, `users.selfie_url`. Re-runnable. |
| `migration_002_verification_workflow.sql` (002) | Adds `verification_status`, `verification_submitted_at`, `verification_reviewed_at`, `verification_reviewed_by` (FK → users.id), `verification_rejection_reason`, then fills `verification_status` from existing data. **Never auto-approves** an old account unless BOTH `is_verified` and `is_female_verified` are 1; inconsistent rows are reset to unverified, backed up in `users_verification_backup_002`, and reported. Re-runnable. |
| `sample_data.sql` | Local test users/rides. **Local only** - every account shares a publicly known test password. |
| `make_admin_and_approve_test_users.sql` | Turns one account into ADMIN / approves test accounts. |
| `EER_Diagram.pdf` | ER diagram (does not yet show the five new `users` verification columns). |

## A) Brand-new database
1. In MySQL Workbench: `CREATE DATABASE vera CHARACTER SET utf8mb4;`
2. `USE vera;` then run `vera_backup.sql`.
3. *(optional)* run `sample_data.sql`.
4. No migration needed.

## B) Database you already have (already contains data) - do NOT run `vera_backup.sql`
Run in this order, once each (they are safe to repeat):
1. `migration_add_verification_columns.sql`
2. `migration_002_verification_workflow.sql`

Existing rows are kept. Afterwards: users become `VERIFIED` only when **both** `is_verified = 1` and
`is_female_verified = 1`. A record where only one flag is set is inconsistent: both flags are reset to 0 (the original
values are saved once in `users_verification_backup_002` and printed by the script) and the user must be re-reviewed.
Users who uploaded both photos but are not verified become `PENDING` (they show up in the admin queue); everyone else
is `NOT_SUBMITTED`. ONLINE drivers who are not fully verified are set OFFLINE.
Tip: take a dump of your database first, and run the script against a copy if you can.
Photo files uploaded by the earlier version (stored as `/uploads/verification/<file>`) still work: they are
served through the new protected endpoint if the files are still in `backend/uploads/verification/`.

## Check it worked
```sql
SELECT email, role, is_verified, verification_status FROM users;
DESCRIBE users;   -- should list the verification_* columns
```

Never commit real database passwords. The connection details are configured locally (see `backend/README.md`).
