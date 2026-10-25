# VERA - final review: what changed and what you must do

## Manual steps (in this order)
1. **Rotate secrets.** Your previous `application.properties` was tracked by Git with a real MySQL password and
   JWT secret (older commits contain them too). Change your MySQL password and use a NEW `jwt.secret`.
2. **Create your local config:** copy `backend/src/main/resources/application-local.properties.example` to
   `application-local.properties` and fill in the new values (this file is git-ignored). Without it the backend will not start.
3. **Migrate your existing database** (do NOT import `vera_backup.sql` over it): run
   `database/migration_add_verification_columns.sql`, then `database/migration_002_verification_workflow.sql`
   (both safe to re-run). New empty database? Import `database/vera_backup.sql` only.
4. **Existing accounts and the migration.** Migration 002 does **not** auto-approve old accounts:
   * an account becomes `VERIFIED` only if **both** `is_verified = 1` **and** `is_female_verified = 1`;
   * if the two flags disagree (inconsistent legacy record) both are reset to 0 and the account must be
     re-reviewed (photos uploaded -> `PENDING` in the admin queue, otherwise `NOT_SUBMITTED`);
   * a driver who is no longer fully verified is set `OFFLINE`;
   * the original flag values are copied once into `users_verification_backup_002`, and the script prints the
     inconsistent rows first. Check that output before you continue.
   Drivers also need `is_approved = 1` (admin page) to go online.
5. Re-copy any ID/selfie test photos you want to keep into `backend/uploads/verification/` (they were not packaged).
6. **Git** (run in your own repo - nothing was committed or pushed for you):
   * **Keep `backend/src/main/resources/application.properties` tracked and commit it normally.** It now holds only
     safe placeholders / `${ENV_VAR}` references and is the shared base configuration the backend needs to start.
     **Do NOT** run `git rm --cached` on it.
   * `backend/src/main/resources/application-local.properties` (your real password + JWT secret) stays **ignored**
     by `.gitignore`; only `application-local.properties.example` is committed. Check with
     `git status` that `application-local.properties` never shows up.
   * Stop tracking the files that should never have been committed (`--ignore-unmatch` makes git skip any path
     that is not in your index instead of aborting):
     ```
     git rm --cached --ignore-unmatch backend/user-management.zip database/vera-db.zip
     git rm -r --cached --ignore-unmatch .idea .vscode database/vera-db
     ```
   * **The old MySQL password and JWT secret still exist in earlier commits** (the old `application.properties` was
     committed with real values). Making the file safe now does not remove them from history. They must be
     **rotated** (new MySQL password, new `jwt.secret`) - that is step 1 and it is mandatory. If the repository is
     public, also consider rewriting history (e.g. `git filter-repo`) and tell the team to re-clone.

## What changed (key files)
* Secrets: `application.properties` is now placeholder/env-only; `application-local.properties.example` added;
  `.gitignore` rewritten (secrets, uploads, build output, IDE files, archives); real-looking values removed from the
  old example file, nested `vera-db` project (had its own DB password) and old `user-management.zip`; tokens removed from the Postman collection.
* Identity photos: `/uploads/**` no longer public (`SecurityConfig`, `WebConfig` removed). New protected endpoint
  `GET /api/users/{id}/verification/{id-document|selfie}`; storage in `VerificationStorageService`
  (real file-type check, 10 MB, server-generated names, path-traversal safe).
* Verification workflow: `VerificationService`, `VerificationController`, `VerificationStatus`, new `User` columns,
  `GET /api/users/pending-verification`, `PUT /api/users/{id}/verify?approve=&reason=`; `/api/users/me` now returns `verificationStatus`.
  `admin.js` loads photos with the admin token; `verification.js` shows PENDING/VERIFIED/REJECTED.
* Authorization: ownership checks in `RideService`, `DriverService`, `RatingService`, `PaymentService`, `SosAlertService`
  (+ matching controllers); JWT filter re-reads role/active flag from the DB; proper 401/403/404/409 JSON errors.
* Rules enforced in the backend: a passenger needs **both** `is_verified` and `is_female_verified` to book; a driver needs to be approved **and** have both flags to go online / accept / list pending rides (one shared rule: `User.meetsVerificationRequirements()`);
  race-safe ride acceptance (row lock); drivers see a trimmed pending-ride list.
* Frontend: no silent pickup fallback in `bookRide.js`; escaped output in `driverDashboard.js`; clearer server messages.
* Removed duplicates: stray `com.vera.backend` package/app class/test, `test.java`, `database/vera-db*`,
  `backend/user-management.zip`, duplicate `EER Diagram.pdf` (identical copy kept as `EER_Diagram.pdf`).

## Final corrections (this revision)
* **Both verification flags enforced everywhere.** `User.meetsVerificationRequirements()` (= `is_verified AND is_female_verified`)
  is used by booking (`RideService.requestRide`), driver online (`DriverService.updateDriverStatus`) and the driver ride
  checks (`RideService.assertDriverMayWork`: list pending, accept). `/api/users/me` `verified` reports the same rule, and a
  half-verified legacy account can re-submit photos instead of getting stuck on "already verified".
* **Migration 002 rewritten** so legacy rows are never auto-approved from one flag (see step 4). `sample_data.sql` uses the same rule.
* **New unit tests** (`RideServiceTest`, `DriverServiceTest`, `VerificationServiceTest`, helper `TestData.userWithFlags`):
  passenger / driver with only `is_verified`, only `is_female_verified`, or both; half-verified drivers may still go OFFLINE;
  a half-verified legacy account can re-submit and is not auto-approved; approve sets both flags; reject clears both.
* **Git instructions corrected** (step 6).

## What has NOT been verified
This revision was edited and checked by reading the code (brace/bracket balance and a Java syntax pass), but:
* **`mvn test` has not been run** (no Maven Central access where this was prepared) - the new and existing unit tests are unrun.
  Run `mvn test` in `backend/` (or `.\mvnw.cmd test` on Windows) and fix anything it reports.
* **No real database test**: migration 002 and `sample_data.sql` have not been executed against MySQL. Test them on a
  copy of your database first (take a dump), then check the printed inconsistent-row report and the final `SELECT`.
* **No browser test**: the frontend flows (admin page, booking, driver dashboard, tracking) were not run in a browser.
