-- Step 25.1: profile pictures
ALTER TABLE users ADD COLUMN avatar_url MEDIUMTEXT AFTER bio;

-- Step 25.3: remove the Dropped status
-- (Safe Updates is turned off for the DELETE, then back on)
SET SQL_SAFE_UPDATES = 0;
DELETE FROM diary_entries WHERE status = 'dropped';
ALTER TABLE diary_entries MODIFY status ENUM('plan', 'watching', 'completed') NOT NULL DEFAULT 'plan';
SET SQL_SAFE_UPDATES = 1;

-- Step 26.1: likes for films and series
CREATE TABLE title_likes (
    user_id INT NOT NULL,
    title_id INT NOT NULL,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    PRIMARY KEY (user_id, title_id),
    FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE,
    FOREIGN KEY (title_id) REFERENCES titles(id) ON DELETE CASCADE
);

-- Step 27.2: favorites the user picks (top 5 films and top 5 series)
CREATE TABLE favorites (
    user_id INT NOT NULL,
    kind ENUM('film', 'series') NOT NULL,
    position TINYINT NOT NULL,
    title_id INT NOT NULL,
    PRIMARY KEY (user_id, kind, position),
    UNIQUE (user_id, title_id),
    FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE,
    FOREIGN KEY (title_id) REFERENCES titles(id) ON DELETE CASCADE
);

-- Step 33.4: likes for lists
CREATE TABLE list_likes (
    user_id INT NOT NULL,
    list_id INT NOT NULL,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    PRIMARY KEY (user_id, list_id),
    FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE,
    FOREIGN KEY (list_id) REFERENCES lists(id) ON DELETE CASCADE
);

-- Step 33.5: saved lists
CREATE TABLE list_saves (
    user_id INT NOT NULL,
    list_id INT NOT NULL,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    PRIMARY KEY (user_id, list_id),
    FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE,
    FOREIGN KEY (list_id) REFERENCES lists(id) ON DELETE CASCADE
);

-- Step 33.6: comments on lists
CREATE TABLE list_comments (
    id INT AUTO_INCREMENT PRIMARY KEY,
    list_id INT NOT NULL,
    user_id INT NOT NULL,
    body VARCHAR(500) NOT NULL,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (list_id) REFERENCES lists(id) ON DELETE CASCADE,
    FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
);

-- Step 33.10: friends who can add titles to a list
CREATE TABLE list_collaborators (
    list_id INT NOT NULL,
    user_id INT NOT NULL,
    status ENUM('pending', 'accepted') NOT NULL DEFAULT 'pending',
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    PRIMARY KEY (list_id, user_id),
    FOREIGN KEY (list_id) REFERENCES lists(id) ON DELETE CASCADE,
    FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
);
