-- Step 25.1: profile pictures
ALTER TABLE users ADD COLUMN avatar_url MEDIUMTEXT AFTER bio;

-- Step 25.3: remove the Dropped status
-- (Safe Updates is turned off for the DELETE, then back on)
SET SQL_SAFE_UPDATES = 0;
DELETE FROM diary_entries WHERE status = 'dropped';
ALTER TABLE diary_entries MODIFY status ENUM('plan', 'watching', 'completed') NOT NULL DEFAULT 'plan';
SET SQL_SAFE_UPDATES = 1;
