const express = require("express");
const router = express.Router();
const db = require("../config/db");
const { requireAuth, optionalAuth, blockAdmin } = require("../middleware/auth");

// How many people like a title, and whether the viewer is one of them
async function likeInfo(titleId, viewerId) {
  const [[info]] = await db.query(
    `SELECT
       (SELECT COUNT(*) FROM title_likes WHERE title_id = ?) AS like_count,
       EXISTS (SELECT 1 FROM title_likes WHERE title_id = ? AND user_id = ?) AS liked`,
    [titleId, titleId, viewerId]
  );

  return { like_count: Number(info.like_count), liked: Boolean(info.liked) };
}

// GET: The ids of every film and series I liked (for the hearts on posters)
router.get("/mine", requireAuth, async (req, res) => {
  try {
    const [rows] = await db.query("SELECT title_id FROM title_likes WHERE user_id = ?", [req.user.id]);
    res.json(rows.map((row) => row.title_id));
  } catch (error) {
    console.error("Error loading my likes:", error);
    res.status(500).json({ message: "Failed to load your likes" });
  }
});

// GET: Likes of one film or series
router.get("/title/:titleId", optionalAuth, async (req, res) => {
  try {
    res.json(await likeInfo(Number(req.params.titleId), req.user ? req.user.id : 0));
  } catch (error) {
    console.error("Error loading likes:", error);
    res.status(500).json({ message: "Failed to load likes" });
  }
});

// POST: Like a film or series, or unlike it when you already do
router.post("/title/:titleId", requireAuth, blockAdmin, async (req, res) => {
  try {
    const titleId = Number(req.params.titleId);

    const [result] = await db.query(
      "DELETE FROM title_likes WHERE user_id = ? AND title_id = ?",
      [req.user.id, titleId]
    );

    if (result.affectedRows === 0) {
      await db.query("INSERT INTO title_likes (user_id, title_id) VALUES (?, ?)", [req.user.id, titleId]);
    }

    res.json(await likeInfo(titleId, req.user.id));
  } catch (error) {
    console.error("Error liking title:", error);
    res.status(500).json({ message: "Failed to like this title" });
  }
});

module.exports = router;
