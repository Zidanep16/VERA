-- ============================================================
-- VERA Migration 002: manual verification WORKFLOW columns on `users`
-- ============================================================
-- Adds the review state that the admin page and the backend rules use:
--   verification_status            NOT_SUBMITTED | PENDING | VERIFIED | REJECTED
--   verification_submitted_at      when the user uploaded their photos
--   verification_reviewed_at       when an admin approved/rejected
--   verification_reviewed_by       which admin (FK -> users.id)
--   verification_rejection_reason  optional note shown to the user
--
-- SAFE TO RE-RUN. Only ADDS columns, then fills the NEW status column from data you
-- already have. Old accounts are NEVER auto-approved from a single flag:
--
--   BOTH is_verified = 1 AND is_female_verified = 1        -> VERIFIED
--   the two flags DISAGREE (only one is 1 = inconsistent)   -> both flags are reset to 0
--        (the account is NOT trusted), then treated like any unverified account below
--   not verified, BOTH photos uploaded                       -> PENDING  (appears in the admin queue)
--   everyone else                                            -> NOT_SUBMITTED
--
-- Safety nets:
--   * Before anything is changed, the original flag values are copied ONCE into the table
--     users_verification_backup_002 (so you can inspect or restore them).
--   * A driver whose account is no longer fully verified is set OFFLINE (the backend would
--     refuse to let them work anyway). Drivers ON_TRIP are left alone.
--   * A report of the inconsistent rows is printed first so you can see what was reset.
--
-- Order: run migration_add_verification_columns.sql (001) FIRST, then this one.
-- A brand-new database created from the current vera_backup.sql already contains
-- all of these columns; running this script on it changes nothing.
-- ============================================================

USE vera;

DROP PROCEDURE IF EXISTS vera_add_column_if_missing;
DROP PROCEDURE IF EXISTS vera_add_fk_if_missing;

DELIMITER $$
CREATE PROCEDURE vera_add_column_if_missing(
    IN p_table VARCHAR(64), IN p_column VARCHAR(64), IN p_definition VARCHAR(500))
BEGIN
    IF NOT EXISTS (
        SELECT 1 FROM information_schema.COLUMNS
        WHERE TABLE_SCHEMA = DATABASE() AND TABLE_NAME = p_table AND COLUMN_NAME = p_column
    ) THEN
        SET @ddl = CONCAT('ALTER TABLE `', p_table, '` ADD COLUMN `', p_column, '` ', p_definition);
        PREPARE stmt FROM @ddl;
        EXECUTE stmt;
        DEALLOCATE PREPARE stmt;
    END IF;
END$$

CREATE PROCEDURE vera_add_fk_if_missing(
    IN p_table VARCHAR(64), IN p_constraint VARCHAR(64), IN p_definition VARCHAR(500))
BEGIN
    IF NOT EXISTS (
        SELECT 1 FROM information_schema.TABLE_CONSTRAINTS
        WHERE CONSTRAINT_SCHEMA = DATABASE() AND TABLE_NAME = p_table
          AND CONSTRAINT_NAME = p_constraint AND CONSTRAINT_TYPE = 'FOREIGN KEY'
    ) THEN
        SET @ddl = CONCAT('ALTER TABLE `', p_table, '` ADD CONSTRAINT `', p_constraint, '` ', p_definition);
        PREPARE stmt FROM @ddl;
        EXECUTE stmt;
        DEALLOCATE PREPARE stmt;
    END IF;
END$$
DELIMITER ;

-- 001 columns again (harmless if they already exist) so this script also works on its own.
CALL vera_add_column_if_missing('users', 'id_document_url', 'VARCHAR(255) NULL');
CALL vera_add_column_if_missing('users', 'selfie_url',      'VARCHAR(255) NULL');

CALL vera_add_column_if_missing('users', 'verification_status',
    "ENUM('NOT_SUBMITTED','PENDING','VERIFIED','REJECTED') NOT NULL DEFAULT 'NOT_SUBMITTED'");
CALL vera_add_column_if_missing('users', 'verification_submitted_at',     'DATETIME(6) NULL');
CALL vera_add_column_if_missing('users', 'verification_reviewed_at',      'DATETIME(6) NULL');
CALL vera_add_column_if_missing('users', 'verification_reviewed_by',      'VARCHAR(255) NULL');
CALL vera_add_column_if_missing('users', 'verification_rejection_reason', 'VARCHAR(255) NULL');

CALL vera_add_fk_if_missing('users', 'fk_users_verification_reviewed_by',
    'FOREIGN KEY (`verification_reviewed_by`) REFERENCES `users` (`id`) ON DELETE SET NULL');

DROP PROCEDURE IF EXISTS vera_add_column_if_missing;
DROP PROCEDURE IF EXISTS vera_add_fk_if_missing;

-- ------------------------------------------------------------
-- Backfill (non-destructive, never auto-approves inconsistent records)
-- ------------------------------------------------------------

-- MySQL Workbench 'safe update mode' rejects UPDATEs that have no key in the WHERE clause.
SET @old_safe_updates = @@SQL_SAFE_UPDATES;
SET SQL_SAFE_UPDATES = 0;

-- 0) One-time backup of the ORIGINAL flags (never overwritten on re-runs).
CREATE TABLE IF NOT EXISTS users_verification_backup_002 AS
SELECT id, email, role, is_verified, is_female_verified, id_document_url, selfie_url, NOW() AS backed_up_at
  FROM users;

-- 1) Report: records whose two flags disagree (these are the ones that get reset).
SELECT id, email, role, is_verified, is_female_verified,
       'INCONSISTENT - flags will be reset to 0 and the account must be re-reviewed' AS note
  FROM users
 WHERE is_verified <> is_female_verified;

-- 2) Inconsistent records are NOT trusted: reset both flags to 0.
UPDATE users
   SET is_verified = 0,
       is_female_verified = 0
 WHERE is_verified <> is_female_verified;

-- 3) VERIFIED only when BOTH flags support it.
UPDATE users
   SET verification_status = 'VERIFIED'
 WHERE is_verified = 1
   AND is_female_verified = 1
   AND verification_status = 'NOT_SUBMITTED';

-- 4) Not verified but both photos already uploaded -> PENDING, so an admin reviews them.
UPDATE users
   SET verification_status = 'PENDING',
       verification_submitted_at = COALESCE(verification_submitted_at, updated_at)
 WHERE is_verified = 0
   AND id_document_url IS NOT NULL
   AND selfie_url IS NOT NULL
   AND verification_status = 'NOT_SUBMITTED';

-- 5) Everyone else stays NOT_SUBMITTED (the column default).

-- 6) A driver who is not fully verified cannot stay ONLINE.
UPDATE drivers d
  JOIN users u ON u.id = d.user_id
   SET d.status = 'OFFLINE'
 WHERE d.status = 'ONLINE'
   AND (u.is_verified = 0 OR u.is_female_verified = 0);

SET SQL_SAFE_UPDATES = @old_safe_updates;

-- Check:
SELECT email, role, is_verified, is_female_verified, verification_status,
       id_document_url IS NOT NULL AS has_photos
FROM users;
