const express = require("express");
const router = express.Router();
const db = require("../config/db");
const { requireAuth, optionalAuth, blockAdmin } = require("../middleware/auth");
const { isValidRating } = require("../utils/validate");
const { REVIEW_SELECT } = require("../utils/reviewQuery");

// Checks the review form and returns clean values or an error message
function cleanReview(body) {
  const { rating, body: text, has_spoilers } = body;

  if (!isValidRating(rating)) {
    return { error: "Pick a rating from 0.5 to 5 stars." };
  }

  if (typeof text !== "string" || text.trim().length < 3) {
    return { error: "Write at least a few words." };
  }

  return {
    data: {
      rating: Number(rating),
      body: text.trim(),
      has_spoilers: has_spoilers ? 1 : 0
    }
  };
}

// GET: Latest reviews (for the home page)
router.get("/recent", optionalAuth, async (req, res) => {
  try {
    const limit = Math.min(20, Number(req.query.limit) || 4);

    const [reviews] = await db.query(
      `${REVIEW_SELECT} ORDER BY r.created_at DESC LIMIT ?`,
      [req.user ? req.user.id : 0, limit]
    );

    res.json(reviews);
  } catch (error) {
    console.error("Error loading reviews:", error);
    res.status(500).json({ message: "Failed to load reviews" });
  }
});

// GET: Reviews of one title
router.get("/title/:titleId", optionalAuth, async (req, res) => {
  try {
    const [reviews] = await db.query(
      `${REVIEW_SELECT} AND r.title_id = ? ORDER BY r.created_at DESC`,
      [req.user ? req.user.id : 0, Number(req.params.titleId)]
    );

    res.json(reviews);
  } catch (error) {
    console.error("Error loading reviews:", error);
    res.status(500).json({ message: "Failed to load reviews" });
  }
});

// Puts a review's stars in the reviewer's diary, so the log box shows the same rating.
// Not in the diary yet (or only on the watchlist): it becomes a completed log.
async function syncDiaryRating(userId, titleId, rating) {
  await db.query(
    `INSERT INTO diary_entries (user_id, title_id, status, rating, watched_on)
     VALUES (?, ?, 'completed', ?, CURDATE())
     ON DUPLICATE KEY UPDATE
       rating = VALUES(rating),
       status = IF(status = 'plan', 'completed', status)`,
    [userId, titleId, rating]
  );
}

// POST: Write a review
router.post("/", requireAuth, blockAdmin, async (req, res) => {
  try {
    const titleId = Number(req.body.title_id);
    const { error, data } = cleanReview(req.body);

    if (!Number.isInteger(titleId) || titleId < 1) {
      return res.status(400).json({ message: "Invalid title." });
    }

    if (error) {
      return res.status(400).json({ message: error });
    }

    // A title that comes out in a later year can't be reviewed yet
    const [titleRows] = await db.query("SELECT year FROM titles WHERE id = ?", [titleId]);

    if (titleRows.length === 0) {
      return res.status(404).json({ message: "Title not found." });
    }

    if (titleRows[0].year && titleRows[0].year > new Date().getFullYear()) {
      return res.status(400).json({ message: "You can review this once it comes out." });
    }

    const [existing] = await db.query(
      "SELECT id FROM reviews WHERE user_id = ? AND title_id = ?",
      [req.user.id, titleId]
    );

    if (existing.length > 0) {
      return res.status(409).json({
        message: "You already reviewed this title. Edit your review instead."
      });
    }

    const [result] = await db.query(
      `INSERT INTO reviews (user_id, title_id, rating, body, has_spoilers)
       VALUES (?, ?, ?, ?, ?)`,
      [req.user.id, titleId, data.rating, data.body, data.has_spoilers]
    );

    await syncDiaryRating(req.user.id, titleId, data.rating);

    res.status(201).json({ message: "Review saved.", id: result.insertId });
  } catch (error) {
    console.error("Error saving review:", error);
    res.status(500).json({ message: "Failed to save review" });
  }
});

// PUT: Edit my review
router.put("/:id", requireAuth, blockAdmin, async (req, res) => {
  try {
    const { error, data } = cleanReview(req.body);

    if (error) {
      return res.status(400).json({ message: error });
    }

    const [result] = await db.query(
      `UPDATE reviews SET rating = ?, body = ?, has_spoilers = ?
       WHERE id = ? AND user_id = ?`,
      [data.rating, data.body, data.has_spoilers, Number(req.params.id), req.user.id]
    );

    if (result.affectedRows === 0) {
      return res.status(404).json({ message: "Review not found." });
    }

    const [rows] = await db.query("SELECT title_id FROM reviews WHERE id = ?", [Number(req.params.id)]);
    await syncDiaryRating(req.user.id, rows[0].title_id, data.rating);

    res.json({ message: "Review updated." });
  } catch (error) {
    console.error("Error updating review:", error);
    res.status(500).json({ message: "Failed to update review" });
  }
});

// DELETE: Delete my review
router.delete("/:id", requireAuth, blockAdmin, async (req, res) => {
  try {
    const [result] = await db.query(
      "DELETE FROM reviews WHERE id = ? AND user_id = ?",
      [Number(req.params.id), req.user.id]
    );

    if (result.affectedRows === 0) {
      return res.status(404).json({ message: "Review not found." });
    }

    res.json({ message: "Review deleted." });
  } catch (error) {
    console.error("Error deleting review:", error);
    res.status(500).json({ message: "Failed to delete review" });
  }
});

module.exports = router;
