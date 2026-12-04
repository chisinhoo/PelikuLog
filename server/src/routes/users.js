const express = require("express");
const bcrypt = require("bcrypt");
const router = express.Router();
const db = require("../config/db");
const { requireAuth, optionalAuth, blockAdmin } = require("../middleware/auth");
const { REVIEW_SELECT } = require("../utils/reviewQuery");
const { activityQuery, activityPage } = require("../utils/activityQuery");

// Finds an active user by username (returns undefined if not found)
async function findUser(username) {
  const [users] = await db.query(
    "SELECT id, username, display_name, bio, avatar_url, created_at FROM users WHERE username = ? AND status = 'active'",
    [username]
  );

  return users[0];
}



// PUT: Edit my profile
router.put("/me", requireAuth, async (req, res) => {
  try {
    const displayName = String(req.body.display_name || "").trim();
    const bio = String(req.body.bio || "").trim();

    if (!displayName || displayName.length > 80) {
      return res.status(400).json({ message: "Display name must be 1 to 80 characters." });
    }

    if (bio.length > 160) {
      return res.status(400).json({ message: "Bio must be 160 characters or less." });
    }

    // The @username: the same rules as signing up, and no one else can have it
    const [me] = await db.query("SELECT username FROM users WHERE id = ?", [req.user.id]);
    const username = req.body.username === undefined ? me[0].username : String(req.body.username).trim();

    if (!/^[a-zA-Z0-9_]{3,30}$/.test(username)) {
      return res.status(400).json({ message: "Your username must be 3 to 30 letters, numbers or _." });
    }

    const [taken] = await db.query("SELECT id FROM users WHERE username = ? AND id <> ?", [username, req.user.id]);
    if (taken.length > 0) {
      return res.status(400).json({ message: "That username is already taken." });
    }

    // The picture is a small JPEG made by the browser, or null to remove it
    const avatar = req.body.avatar_url || null;

    // A small JPEG made by the browser, or the picture Google gave a Google account
    const fromGoogle = String(avatar).startsWith("https://lh3.googleusercontent.com/");
    if (avatar && !fromGoogle && (!String(avatar).startsWith("data:image/") || avatar.length > 500000)) {
      return res.status(400).json({ message: "That picture can't be used. Try a smaller image." });
    }

    await db.query(
      "UPDATE users SET username = ?, display_name = ?, bio = ?, avatar_url = ? WHERE id = ?",
      [username, displayName, bio || null, avatar, req.user.id]
    );

    res.json({ message: "Profile saved.", username, display_name: displayName, bio, avatar_url: avatar });
  } catch (error) {
    console.error("Error saving profile:", error);
    res.status(500).json({ message: "Failed to save profile" });
  }
});

// PUT: Change my password. Body: { current_password, new_password }
router.put("/me/password", requireAuth, async (req, res) => {
  try {
    const current = String(req.body.current_password || "");
    const next = String(req.body.new_password || "");

    if (next.length < 8) {
      return res.status(400).json({ message: "Your new password must be at least 8 characters." });
    }

    const [users] = await db.query("SELECT password_hash FROM users WHERE id = ?", [req.user.id]);

    if (users.length === 0 || !(await bcrypt.compare(current, users[0].password_hash))) {
      return res.status(400).json({ message: "Your current password is wrong." });
    }

    if (await bcrypt.compare(next, users[0].password_hash)) {
      return res.status(400).json({ message: "Pick a password that's different from your current one." });
    }

    const passwordHash = await bcrypt.hash(next, 10);
    await db.query("UPDATE users SET password_hash = ? WHERE id = ?", [passwordHash, req.user.id]);

    res.json({ message: "Your password was changed." });
  } catch (error) {
    console.error("Error changing password:", error);
    res.status(500).json({ message: "Failed to change your password" });
  }
});

// PUT: Put a title in one of my favorite spots, or empty it (title_id: null)
// Body: { kind: "film" or "series", position: 1 to 5, title_id }
router.put("/me/favorites", requireAuth, blockAdmin, async (req, res) => {
  try {
    const kind = req.body.kind;
    const position = Number(req.body.position);
    const titleId = req.body.title_id ? Number(req.body.title_id) : null;

    if (!["film", "series"].includes(kind) || !(position >= 1 && position <= 5)) {
      return res.status(400).json({ message: "Pick a favorite spot from 1 to 5." });
    }

    if (titleId) {
      const [titles] = await db.query("SELECT type FROM titles WHERE id = ?", [titleId]);

      if (titles.length === 0 || titles[0].type !== kind) {
        return res.status(400).json({ message: `Pick a ${kind === "film" ? "film" : "series"} for this spot.` });
      }
    }

    // Empty the spot, and take the title out of any other spot it was in
    await db.query(
      "DELETE FROM favorites WHERE user_id = ? AND ((kind = ? AND position = ?) OR title_id = ?)",
      [req.user.id, kind, position, titleId || 0]
    );

    if (titleId) {
      await db.query(
        "INSERT INTO favorites (user_id, kind, position, title_id, created_at) VALUES (?, ?, ?, ?, NOW())",
        [req.user.id, kind, position, titleId]
      );
    }

    res.json({ message: "Favorites saved." });
  } catch (error) {
    console.error("Error saving favorites:", error);
    res.status(500).json({ message: "Failed to save favorites" });
  }
});

// PUT: Save the order of my favorites after dragging.
// Body: { kind: "film" or "series", title_ids: [5 ids, null for an empty spot] }
router.put("/me/favorites/order", requireAuth, blockAdmin, async (req, res) => {
  try {
    const kind = req.body.kind;
    const titleIds = req.body.title_ids;

    if (!["film", "series"].includes(kind) || !Array.isArray(titleIds) || titleIds.length !== 5) {
      return res.status(400).json({ message: "Send the 5 favorite spots in order." });
    }

    // Only titles that are already in my favorites for this kind can be moved
    const [current] = await db.query(
      "SELECT title_id, created_at FROM favorites WHERE user_id = ? AND kind = ?",
      [req.user.id, kind]
    );
    const allowed = new Set(current.map((row) => row.title_id));
    const pickedAt = Object.fromEntries(current.map((row) => [row.title_id, row.created_at]));
    const ids = titleIds.map((id) => (id ? Number(id) : null));

    if (ids.some((id) => id && !allowed.has(id))) {
      return res.status(400).json({ message: "Only your favorites can be moved." });
    }

    await db.query("DELETE FROM favorites WHERE user_id = ? AND kind = ?", [req.user.id, kind]);

    const rows = ids
      .map((id, index) => (id ? [req.user.id, kind, index + 1, id, pickedAt[id] || null] : null))
      .filter(Boolean);

    if (rows.length > 0) {
      await db.query("INSERT INTO favorites (user_id, kind, position, title_id, created_at) VALUES ?", [rows]);
    }

    res.json({ message: "Favorites moved." });
  } catch (error) {
    console.error("Error moving favorites:", error);
    res.status(500).json({ message: "Failed to move your favorites" });
  }
});

// The ids of every title a person watched (Watching or Completed) or reviewed.
// It needs the person's id twice.
const WATCHED_IDS = `
  SELECT title_id FROM diary_entries WHERE user_id = ? AND status <> 'plan'
  UNION
  SELECT title_id FROM reviews WHERE user_id = ?
`;

// GET: A profile with counts and favorites
router.get("/:username", optionalAuth, async (req, res) => {
  try {
    const user = await findUser(req.params.username);

    if (!user) {
      return res.status(404).json({ message: "User not found." });
    }

    const viewerId = req.user ? req.user.id : 0;

    const [[counts]] = await db.query(
      `SELECT
         (SELECT COUNT(*) FROM titles t WHERE t.type = 'film' AND t.id IN (${WATCHED_IDS})) AS films,
         (SELECT COUNT(*) FROM titles t WHERE t.type = 'series' AND t.id IN (${WATCHED_IDS})) AS series,
         (SELECT COUNT(*) FROM follows WHERE following_id = ?) AS followers,
         (SELECT COUNT(*) FROM follows WHERE follower_id = ?) AS following,
         EXISTS (
           SELECT 1 FROM follows WHERE follower_id = ? AND following_id = ?
         ) AS is_following`,
      [user.id, user.id, user.id, user.id, user.id, user.id, viewerId, user.id]
    );

    // Favorites: 5 spots for films and 5 for series (null = empty spot)
    const [favoriteRows] = await db.query(
      `SELECT f.kind, f.position, t.id, t.title, t.year, t.poster_url
       FROM favorites f
       JOIN titles t ON t.id = f.title_id
       WHERE f.user_id = ?`,
      [user.id]
    );

    const favorites = { film: [null, null, null, null, null], series: [null, null, null, null, null] };
    favoriteRows.forEach((row) => {
      favorites[row.kind][row.position - 1] = row;
    });

    res.json({
      ...user,
      ...counts,
      is_following: Boolean(counts.is_following),
      is_me: viewerId === user.id,
      favorites
    });
  } catch (error) {
    console.error("Error loading profile:", error);
    res.status(500).json({ message: "Failed to load profile" });
  }
});

// GET: A person's diary (includes watchlist entries)
router.get("/:username/diary", async (req, res) => {
  try {
    const user = await findUser(req.params.username);

    if (!user) {
      return res.status(404).json({ message: "User not found." });
    }

    const [entries] = await db.query(
      `SELECT d.*, t.title, t.year, t.type, t.genres, t.poster_url,
         EXISTS (SELECT 1 FROM title_likes l WHERE l.user_id = d.user_id AND l.title_id = d.title_id) AS liked
       FROM diary_entries d
       JOIN titles t ON t.id = d.title_id
       WHERE d.user_id = ?
       ORDER BY d.updated_at DESC`,
      [user.id]
    );

    res.json(entries);
  } catch (error) {
    console.error("Error loading diary:", error);
    res.status(500).json({ message: "Failed to load diary" });
  }
});

// GET: A person's reviews
router.get("/:username/reviews", optionalAuth, async (req, res) => {
  try {
    const [reviews] = await db.query(
      `${REVIEW_SELECT} AND u.username = ? ORDER BY r.created_at DESC`,
      [req.user ? req.user.id : 0, req.params.username]
    );

    res.json(reviews);
  } catch (error) {
    console.error("Error loading reviews:", error);
    res.status(500).json({ message: "Failed to load reviews" });
  }
});

// Sorts for a person's films and series
const TITLE_SORTS = {
  recent: "d.updated_at DESC",
  rating: "d.rating IS NULL, d.rating DESC, d.updated_at DESC",
  newest: "t.year IS NULL, t.year DESC, t.title",
  oldest: "t.year IS NULL, t.year ASC, t.title",
  title: "t.title ASC"
};

// GET: The films or series a person watched or reviewed (?type=film or ?type=series),
// with their stars and whether they reviewed and liked each one
router.get("/:username/titles", async (req, res) => {
  try {
    const user = await findUser(req.params.username);

    if (!user) {
      return res.status(404).json({ message: "User not found." });
    }

    const type = req.query.type === "series" ? "series" : "film";
    const genre = req.query.genre ? `%${req.query.genre}%` : "%";

    const [titles] = await db.query(
      `SELECT t.id, t.title, t.year, t.genres, t.poster_url, d.rating, d.updated_at AS logged_at,
         EXISTS (SELECT 1 FROM reviews r WHERE r.user_id = ? AND r.title_id = t.id) AS reviewed,
         EXISTS (SELECT 1 FROM title_likes l WHERE l.user_id = ? AND l.title_id = t.id) AS liked
       FROM titles t
       LEFT JOIN diary_entries d ON d.title_id = t.id AND d.user_id = ?
       WHERE t.type = ?
         AND ((d.id IS NOT NULL AND d.status <> 'plan')
           OR EXISTS (SELECT 1 FROM reviews r2 WHERE r2.user_id = ? AND r2.title_id = t.id))
         AND COALESCE(t.genres, '') LIKE ?
       ORDER BY ${TITLE_SORTS[req.query.sort] || TITLE_SORTS.recent}`,
      [user.id, user.id, user.id, type, user.id, genre]
    );

    res.json(titles);
  } catch (error) {
    console.error("Error loading titles:", error);
    res.status(500).json({ message: "Failed to load titles" });
  }
});

// GET: The films and series a person liked, with their stars
router.get("/:username/likes", async (req, res) => {
  try {
    const user = await findUser(req.params.username);

    if (!user) {
      return res.status(404).json({ message: "User not found." });
    }

    const [titles] = await db.query(
      `SELECT t.id, t.title, t.year, t.type, t.genres, t.poster_url, tl.created_at AS liked_at,
         d.rating, 1 AS liked,
         EXISTS (SELECT 1 FROM reviews r WHERE r.user_id = ? AND r.title_id = t.id) AS reviewed
       FROM title_likes tl
       JOIN titles t ON t.id = tl.title_id
       LEFT JOIN diary_entries d ON d.title_id = t.id AND d.user_id = tl.user_id
       WHERE tl.user_id = ?
       ORDER BY tl.created_at DESC`,
      [user.id, user.id]
    );

    res.json(titles);
  } catch (error) {
    console.error("Error loading likes:", error);
    res.status(500).json({ message: "Failed to load likes" });
  }
});

// GET: What a person did lately (logs, reviews, likes, lists and follows)
router.get("/:username/activity", async (req, res) => {
  try {
    const user = await findUser(req.params.username);

    if (!user) {
      return res.status(404).json({ message: "User not found." });
    }

    const [activity] = await db.query(...activityQuery("= ?", user.id, req.query.page));
    res.json(activityPage(activity));
  } catch (error) {
    console.error("Error loading activity:", error);
    res.status(500).json({ message: "Failed to load activity" });
  }
});

// GET: Who a person follows (?show=following) or who follows them (?show=followers)
router.get("/:username/follows", optionalAuth, async (req, res) => {
  try {
    const user = await findUser(req.params.username);

    if (!user) {
      return res.status(404).json({ message: "User not found." });
    }

    const viewerId = req.user ? req.user.id : 0;
    const followers = req.query.show === "followers";

    const [people] = await db.query(
      `SELECT u.id, u.username, u.display_name, u.avatar_url, u.bio,
         EXISTS (
           SELECT 1 FROM follows mine WHERE mine.follower_id = ? AND mine.following_id = u.id
         ) AS is_following
       FROM follows f
       JOIN users u ON u.id = ${followers ? "f.follower_id" : "f.following_id"}
       WHERE ${followers ? "f.following_id" : "f.follower_id"} = ? AND u.status = 'active'
       ORDER BY f.created_at DESC`,
      [viewerId, user.id]
    );

    res.json(people);
  } catch (error) {
    console.error("Error loading community:", error);
    res.status(500).json({ message: "Failed to load community" });
  }
});

// POST: Follow or unfollow someone
router.post("/:username/follow", requireAuth, blockAdmin, async (req, res) => {
  try {
    const user = await findUser(req.params.username);

    if (!user) {
      return res.status(404).json({ message: "User not found." });
    }

    if (user.id === req.user.id) {
      return res.status(400).json({ message: "You cannot follow yourself." });
    }

    const [existing] = await db.query(
      "SELECT 1 FROM follows WHERE follower_id = ? AND following_id = ?",
      [req.user.id, user.id]
    );

    if (existing.length > 0) {
      await db.query(
        "DELETE FROM follows WHERE follower_id = ? AND following_id = ?",
        [req.user.id, user.id]
      );
    } else {
      await db.query(
        "INSERT INTO follows (follower_id, following_id) VALUES (?, ?)",
        [req.user.id, user.id]
      );
    }

    res.json({ is_following: existing.length === 0 });
  } catch (error) {
    console.error("Error following user:", error);
    res.status(500).json({ message: "Failed to follow user" });
  }
});

module.exports = router;
