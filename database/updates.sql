-- Step 25.1: profile pictures
ALTER TABLE users ADD COLUMN avatar_url MEDIUMTEXT AFTER bio;
