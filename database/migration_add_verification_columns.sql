-- ============================================================
-- VERA Migration 001: ID + selfie photo columns on `users`
-- ============================================================
-- SAFE TO RE-RUN: each column is only added if it is missing.
-- Nothing is dropped, renamed or deleted, and no existing row is changed.
--
-- Run this on a database that was created BEFORE the verification feature
-- existed (i.e. `users` has no id_document_url / selfie_url columns).
-- A brand-new database created from the current vera_backup.sql already
-- has these columns - running this script on it does nothing.
--
-- Run it in MySQL Workbench or the mysql command line (both understand DELIMITER).
-- ============================================================

USE vera;

DROP PROCEDURE IF EXISTS vera_add_column_if_missing;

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
DELIMITER ;

CALL vera_add_column_if_missing('users', 'id_document_url', 'VARCHAR(255) NULL');
CALL vera_add_column_if_missing('users', 'selfie_url',      'VARCHAR(255) NULL');

DROP PROCEDURE IF EXISTS vera_add_column_if_missing;

-- Check:
SELECT COLUMN_NAME, COLUMN_TYPE, IS_NULLABLE
FROM information_schema.COLUMNS
WHERE TABLE_SCHEMA = DATABASE() AND TABLE_NAME = 'users'
  AND COLUMN_NAME IN ('id_document_url', 'selfie_url');
