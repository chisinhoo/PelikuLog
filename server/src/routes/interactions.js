const express = require("express");
const router = express.Router();
const db = require("../config/db");
const { requireAuth, blockAdmin } = require("../middleware/auth");

const REPORT_REASONS = ["Unmarked spoiler", "Off-topic review", "Harassment", "Spam"];

// POST: Like or unlike a review
router.post("/:id/like", requireAuth, blockAdmin, async (req, res) => {
  try {
    const reviewId = Number(req.params.id);

    const [existing] = await db.query(
      "SELECT 1 FROM likes WHERE user_id = ? AND review_id = ?",
      [req.user.id, reviewId]
    );

    if (existing.length > 0) {
      await db.query(
        "DELETE FROM likes WHERE user_id = ? AND review_id = ?",
        [req.user.id, reviewId]
      );
    } else {
      await db.query(
        "INSERT INTO likes (user_id, review_id) VALUES (?, ?)",
        [req.user.id, reviewId]
      );
    }

    const [[{ like_count }]] = await db.query(
      "SELECT COUNT(*) AS like_count FROM likes WHERE review_id = ?",
      [reviewId]
    );

    res.json({ liked: existing.length === 0, like_count });
  } catch (error) {
    console.error("Error liking review:", error);
    res.status(500).json({ message: "Failed to like review" });
  }
});

// GET: Comments on a review
router.get("/:id/comments", async (req, res) => {
  try {
    const [comments] = await db.query(
      `SELECT c.id, c.body, c.created_at, u.id AS user_id, u.username, u.display_name
       FROM comments c
       JOIN users u ON u.id = c.user_id
       WHERE c.review_id = ?
       ORDER BY c.created_at ASC`,
      [Number(req.params.id)]
    );

    res.json(comments);
  } catch (error) {
    console.error("Error loading comments:", error);
    res.status(500).json({ message: "Failed to load comments" });
  }
});

// POST: Add a comment
router.post("/:id/comments", requireAuth, blockAdmin, async (req, res) => {
  try {
    const body = String(req.body.body || "").trim();

    if (!body || body.length > 500) {
      return res.status(400).json({ message: "Comments must be 1 to 500 characters." });
    }

    await db.query(
      "INSERT INTO comments (review_id, user_id, body) VALUES (?, ?, ?)",
      [Number(req.params.id), req.user.id, body]
    );

    res.status(201).json({ message: "Comment posted." });
  } catch (error) {
    console.error("Error posting comment:", error);
    res.status(500).json({ message: "Failed to post comment" });
  }
});

// DELETE: Remove a comment (its author or an admin)
router.delete("/comments/:commentId", requireAuth, async (req, res) => {
  try {
    const [result] = await db.query(
      "DELETE FROM comments WHERE id = ? AND (user_id = ? OR ? = 'admin')",
      [Number(req.params.commentId), req.user.id, req.user.role]
    );

    if (result.affectedRows === 0) {
      return res.status(404).json({ message: "Comment not found." });
    }

    res.json({ message: "Comment deleted." });
  } catch (error) {
    console.error("Error deleting comment:", error);
    res.status(500).json({ message: "Failed to delete comment" });
  }
});

// POST: Report a review to the admins
router.post("/:id/report", requireAuth, blockAdmin, async (req, res) => {
  try {
    const { reason } = req.body;

    if (!REPORT_REASONS.includes(reason)) {
      return res.status(400).json({ message: "Choose a reason." });
    }

    await db.query(
      "INSERT INTO reports (review_id, reporter_id, reason) VALUES (?, ?, ?)",
      [Number(req.params.id), req.user.id, reason]
    );

    res.status(201).json({ message: "Thanks. An admin will look at this review." });
  } catch (error) {
    console.error("Error reporting review:", error);
    res.status(500).json({ message: "Failed to report review" });
  }
});

module.exports = router;
