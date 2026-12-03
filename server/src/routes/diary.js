const express = require("express");
const router = express.Router();
const db = require("../config/db");
const { requireAuth, blockAdmin } = require("../middleware/auth");
const { isValidRating, isValidDate, STATUSES } = require("../utils/validate");

// Every diary route needs a logged-in user
router.use(requireAuth, blockAdmin);

// Gives your review of this title the same stars as your log (if you reviewed it).
// A log without stars leaves the review as it is.
async function syncReviewRating(userId, titleId, rating) {
  if (!rating) return;

  await db.query(
    "UPDATE reviews SET rating = ? WHERE user_id = ? AND title_id = ?",
    [rating, userId, titleId]
  );
}

// Checks the log form and returns clean values or an error message
function cleanEntry(body) {
  const { status, rating, watched_on } = body;

  if (!STATUSES.includes(status)) {
    return { error: "Choose a status before logging this title." };
  }

  if (rating !== null && rating !== undefined && rating !== "" && !isValidRating(rating)) {
    return { error: "Rating must be between 0.5 and 5 stars." };
  }

  if (watched_on && !isValidDate(watched_on)) {
    return { error: "Please enter a valid date." };
  }

  return {
    data: {
      status,
      rating: rating ? Number(rating) : null,
      watched_on: watched_on || null
    }
  };
}

const ENTRY_SELECT = `
  SELECT d.*, t.title, t.year, t.type, t.poster_url
  FROM diary_entries d
  JOIN titles t ON t.id = d.title_id
`;

// GET: Load my diary (newest first)
router.get("/", async (req, res) => {
  try {
    const [entries] = await db.query(
      `${ENTRY_SELECT} WHERE d.user_id = ? ORDER BY d.updated_at DESC`,
      [req.user.id]
    );

    res.json(entries);
  } catch (error) {
    console.error("Error loading diary:", error);
    res.status(500).json({ message: "Failed to load diary" });
  }
});

// GET: My entry for one title (or null)
router.get("/title/:titleId", async (req, res) => {
  try {
    const [entries] = await db.query(
      `${ENTRY_SELECT} WHERE d.user_id = ? AND d.title_id = ?`,
      [req.user.id, Number(req.params.titleId)]
    );

    res.json(entries[0] || null);
  } catch (error) {
    console.error("Error loading entry:", error);
    res.status(500).json({ message: "Failed to load entry" });
  }
});

// POST: Log a title (if it is already logged, update it instead)
router.post("/", async (req, res) => {
  try {
    const titleId = Number(req.body.title_id);
    const { error, data } = cleanEntry(req.body);

    if (!Number.isInteger(titleId) || titleId < 1) {
      return res.status(400).json({ message: "Invalid title." });
    }

    if (error) {
      return res.status(400).json({ message: error });
    }

    await db.query(
      `INSERT INTO diary_entries (user_id, title_id, status, rating, watched_on)
       VALUES (?, ?, ?, ?, ?)
       ON DUPLICATE KEY UPDATE
         status = VALUES(status),
         rating = VALUES(rating),
         watched_on = VALUES(watched_on)`,
      [req.user.id, titleId, data.status, data.rating, data.watched_on]
    );

    await syncReviewRating(req.user.id, titleId, data.rating);

    res.status(201).json({ message: "Saved to your diary." });
  } catch (error) {
    console.error("Error saving entry:", error);
    res.status(500).json({ message: "Failed to save entry" });
  }
});

// PUT: Update one of my entries
router.put("/:id", async (req, res) => {
  try {
    const { error, data } = cleanEntry(req.body);

    if (error) {
      return res.status(400).json({ message: error });
    }

    const [result] = await db.query(
      `UPDATE diary_entries
       SET status = ?, rating = ?, watched_on = ?
       WHERE id = ? AND user_id = ?`,
      [data.status, data.rating, data.watched_on, Number(req.params.id), req.user.id]
    );

    if (result.affectedRows === 0) {
      return res.status(404).json({ message: "Entry not found." });
    }

    const [rows] = await db.query("SELECT title_id FROM diary_entries WHERE id = ?", [Number(req.params.id)]);
    await syncReviewRating(req.user.id, rows[0].title_id, data.rating);

    res.json({ message: "Diary entry updated." });
  } catch (error) {
    console.error("Error updating entry:", error);
    res.status(500).json({ message: "Failed to update entry" });
  }
});

// DELETE: Remove one of my entries
router.delete("/:id", async (req, res) => {
  try {
    const [entries] = await db.query(
      "SELECT title_id, status FROM diary_entries WHERE id = ? AND user_id = ?",
      [Number(req.params.id), req.user.id]
    );

    if (entries.length === 0) {
      return res.status(404).json({ message: "Entry not found." });
    }

    const entry = entries[0];
    await db.query("DELETE FROM diary_entries WHERE id = ?", [Number(req.params.id)]);

    // A watched title leaves with your review (its likes and comments go with it) and your like.
    // Taking a title off the watchlist doesn't remove anything else.
    if (entry.status !== "plan") {
      await db.query("DELETE FROM reviews WHERE user_id = ? AND title_id = ?", [req.user.id, entry.title_id]);
      await db.query("DELETE FROM title_likes WHERE user_id = ? AND title_id = ?", [req.user.id, entry.title_id]);
    }

    res.json({ message: "Removed from your diary." });
  } catch (error) {
    console.error("Error deleting entry:", error);
    res.status(500).json({ message: "Failed to delete entry" });
  }
});

module.exports = router;
