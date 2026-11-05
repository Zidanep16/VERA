-- ============================================================
-- VERA Migration 003: foreign keys on `sos_alerts`
-- ============================================================
-- SOS alerts already work in the app: the backend (SosAlert entity) links every
-- alert to the user who raised it and, when sent from a trip, to that ride.
-- The database table itself had no FOREIGN KEY constraints, so MySQL did not
-- guarantee those links. This script adds them:
--
--   sos_alerts.user_id -> users.id   (required; a user with alerts cannot be deleted)
--   sos_alerts.ride_id -> rides.id   (optional; if a ride is ever deleted, ride_id becomes NULL
--                                     and the alert itself is kept)
--
-- SAFE TO RE-RUN. Nothing is added twice.
-- Before adding the keys, any alert that points at a user or ride that no longer exists
-- is copied into sos_alerts_orphans_003 (so nothing is lost) and then:
--   * a missing ride  -> ride_id is set to NULL (the alert is kept)
--   * a missing user  -> the alert is removed from sos_alerts (it stays in the orphans table)
-- A report of those rows is printed first. On a normal database the report is empty.
--
-- Order: run after migration 001 and 002. A brand-new database created from the current
-- vera_backup.sql already has these keys; running this script on it changes nothing.
-- Tip: take a backup first (database/backup.bat).
-- ============================================================

-- Local database name is `vera`. On Railway it is usually `railway`: change this line to match.
USE vera;

-- 1) Report rows that would break the new keys (normally returns nothing)
SELECT a.id, a.user_id, a.ride_id, a.created_at,
       CASE WHEN u.id IS NULL THEN 'user missing' ELSE 'ride missing' END AS problem
FROM sos_alerts a
LEFT JOIN users u ON u.id = a.user_id
LEFT JOIN rides r ON r.id = a.ride_id
WHERE u.id IS NULL OR (a.ride_id IS NOT NULL AND r.id IS NULL);

-- 2) Keep a copy of those rows before anything changes
CREATE TABLE IF NOT EXISTS sos_alerts_orphans_003 LIKE sos_alerts;

INSERT IGNORE INTO sos_alerts_orphans_003
SELECT a.*
FROM sos_alerts a
LEFT JOIN users u ON u.id = a.user_id
LEFT JOIN rides r ON r.id = a.ride_id
WHERE u.id IS NULL OR (a.ride_id IS NOT NULL AND r.id IS NULL);

-- 3) Clean up the broken links
UPDATE sos_alerts a
LEFT JOIN rides r ON r.id = a.ride_id
SET a.ride_id = NULL
WHERE a.ride_id IS NOT NULL AND r.id IS NULL;

DELETE a FROM sos_alerts a
LEFT JOIN users u ON u.id = a.user_id
WHERE u.id IS NULL;

-- 4) Add the foreign keys (only if they are not there yet)
DROP PROCEDURE IF EXISTS vera_add_fk_if_missing;

DELIMITER $$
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

CALL vera_add_fk_if_missing('sos_alerts', 'fk_sos_alerts_user',
    'FOREIGN KEY (`user_id`) REFERENCES `users` (`id`)');
CALL vera_add_fk_if_missing('sos_alerts', 'fk_sos_alerts_ride',
    'FOREIGN KEY (`ride_id`) REFERENCES `rides` (`id`) ON DELETE SET NULL');

DROP PROCEDURE IF EXISTS vera_add_fk_if_missing;

-- 5) Check: both keys should be listed
SELECT CONSTRAINT_NAME, COLUMN_NAME, REFERENCED_TABLE_NAME, REFERENCED_COLUMN_NAME
FROM information_schema.KEY_COLUMN_USAGE
WHERE TABLE_SCHEMA = DATABASE() AND TABLE_NAME = 'sos_alerts' AND REFERENCED_TABLE_NAME IS NOT NULL;
