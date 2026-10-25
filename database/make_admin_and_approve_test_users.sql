-- Run in MySQL Workbench (schema `vera`). Replace the emails with real test accounts.
USE vera;

-- 1) Make ONE account an admin (register it normally in the app first).
UPDATE users SET role = 'ADMIN', is_verified = 1, is_female_verified = 1, verification_status = 'VERIFIED'
WHERE email = 'ADMIN_EMAIL_HERE';

-- 2) OPTIONAL shortcut: approve an existing test account without the admin page.
-- UPDATE users SET is_verified = 1, is_female_verified = 1, verification_status = 'VERIFIED' WHERE email = 'TEST_EMAIL_HERE';
-- (Drivers ALSO need approval: UPDATE drivers SET is_approved = 1 WHERE user_id = (SELECT id FROM users WHERE email = 'TEST_EMAIL_HERE');)

-- Check:
SELECT email, role, is_verified, is_female_verified, verification_status, id_document_url IS NOT NULL AS has_photos FROM users;
