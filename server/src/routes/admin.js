const express = require("express");
const router = express.Router();
const db = require("../config/db");
const { requireAuth, requireAdmin } = require("../middleware/auth");

// Every route in this file needs a logged-in admin
router.use(requireAuth, requireAdmin);

/* ---------- TITLES ---------- */

// Checks the title form and returns clean values or an error message
function cleanTitle(body) {
  const { title, type, year, genres, runtime, overview, poster_url } = body;

  if (typeof title !== "string" || !title.trim()) {
    return { error: "Please enter a title." };
  }

  if (type !== "film" && type !== "series") {
    return { error: "Type must be film or series." };
  }

  if (year && (!Number.isInteger(Number(year)) || Number(year) < 1870 || Number(year) > 2100)) {
    return { error: "Please enter a valid year." };
  }

  if (runtime && (!Number.isInteger(Number(runtime)) || Number(runtime) < 1)) {
    return { error: "Runtime must be a whole number of minutes." };
  }

  return {
    data: [
      title.trim(),
      type,
      year ? Number(year) : null,
      genres ? String(genres).trim() : null,
      runtime ? Number(runtime) : null,
      overview ? String(overview).trim() : null,
      poster_url ? String(poster_url).trim() : null
    ]
  };
}

// GET: Load all titles (with optional search)
router.get("/titles", async (req, res) => {
  try {
    const search = req.query.q ? `%${req.query.q}%` : "%";

    const [titles] = await db.query(
      "SELECT * FROM titles WHERE title LIKE ? ORDER BY id DESC",
      [search]
    );

    res.json(titles);
  } catch (error) {
    console.error("Error loading titles:", error);
    res.status(500).json({ message: "Failed to load titles" });
  }
});

// POST: Save a new title
router.post("/titles", async (req, res) => {
  try {
    const { error, data } = cleanTitle(req.body);

    if (error) {
      return res.status(400).json({ message: error });
    }

    const [result] = await db.query(
      `INSERT INTO titles (title, type, year, genres, runtime, overview, poster_url)
       VALUES (?, ?, ?, ?, ?, ?, ?)`,
      data
    );

    res.status(201).json({
      message: "Title saved successfully",
      id: result.insertId
    });
  } catch (error) {
    console.error("Error saving title:", error);
    res.status(500).json({ message: "Failed to save title" });
  }
});

// PUT: Update a title
router.put("/titles/:id", async (req, res) => {
  try {
    const { error, data } = cleanTitle(req.body);

    if (error) {
      return res.status(400).json({ message: error });
    }

    const [result] = await db.query(
      `UPDATE titles
       SET title = ?, type = ?, year = ?, genres = ?, runtime = ?, overview = ?, poster_url = ?
       WHERE id = ?`,
      [...data, Number(req.params.id)]
    );

    if (result.affectedRows === 0) {
      return res.status(404).json({ message: "Title not found." });
    }

    res.json({ message: "Title updated successfully" });
  } catch (error) {
    console.error("Error updating title:", error);
    res.status(500).json({ message: "Failed to update title" });
  }
});

// DELETE: Remove a title
router.delete("/titles/:id", async (req, res) => {
  try {
    const [result] = await db.query(
      "DELETE FROM titles WHERE id = ?",
      [Number(req.params.id)]
    );

    if (result.affectedRows === 0) {
      return res.status(404).json({ message: "Title not found." });
    }

    res.json({ message: "Title deleted successfully" });
  } catch (error) {
    console.error("Error deleting title:", error);
    res.status(500).json({ message: "Failed to delete title" });
  }
});



module.exports = router;
