const express = require("express");
const router = express.Router();
const db = require("../config/db");
const { requireAuth } = require("../middleware/auth");

// GET: Recent activity of the people I follow
// UNION ALL joins three kinds of activity into one list:
// reviews, diary logs and titles added to public lists.
router.get("/", requireAuth, async (req, res) => {
  try {
    const following = "SELECT following_id FROM follows WHERE follower_id = ?";

    const [activity] = await db.query(
      `SELECT 'review' AS kind, r.id, r.created_at, r.rating, NULL AS status,
              u.username, u.display_name, u.avatar_url, t.id AS title_id, t.title, t.poster_url,
              NULL AS list_id, NULL AS list_name
       FROM reviews r
       JOIN users u ON u.id = r.user_id
       JOIN titles t ON t.id = r.title_id
       WHERE r.user_id IN (${following})

       UNION ALL

       SELECT 'log', d.id, d.updated_at, d.rating, d.status,
              u.username, u.display_name, u.avatar_url, t.id, t.title, t.poster_url,
              NULL, NULL
       FROM diary_entries d
       JOIN users u ON u.id = d.user_id
       JOIN titles t ON t.id = d.title_id
       WHERE d.user_id IN (${following})

       UNION ALL

       SELECT 'list', li.id, l.created_at, NULL, NULL,
              u.username, u.display_name, u.avatar_url, t.id, t.title, t.poster_url,
              l.id, l.name
       FROM list_items li
       JOIN lists l ON l.id = li.list_id
       JOIN users u ON u.id = l.user_id
       JOIN titles t ON t.id = li.title_id
       WHERE l.is_public = 1 AND l.user_id IN (${following})

       ORDER BY created_at DESC
       LIMIT 30`,
      [req.user.id, req.user.id, req.user.id]
    );

    res.json(activity);
  } catch (error) {
    console.error("Error loading feed:", error);
    res.status(500).json({ message: "Failed to load activity" });
  }
});

module.exports = router;
