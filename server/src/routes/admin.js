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


// TMDB genre numbers and their names
const TMDB_GENRES = {
  28: "Action", 12: "Adventure", 16: "Animation", 35: "Comedy", 80: "Crime",
  99: "Documentary", 18: "Drama", 10751: "Family", 14: "Fantasy", 36: "History",
  27: "Horror", 10402: "Music", 9648: "Mystery", 10749: "Romance", 878: "Sci-Fi",
  53: "Thriller", 10752: "War", 37: "Western", 10759: "Action", 10765: "Sci-Fi",
  10762: "Kids", 10764: "Reality", 10768: "War"
};

// POST: Search TMDB and save the results as titles
router.post("/titles/import", async (req, res) => {
  try {
    const query = String(req.body.query || "").trim();

    if (!process.env.TMDB_API_KEY) {
      return res.status(400).json({ message: "Add TMDB_API_KEY to server/.env first." });
    }

    if (!query) {
      return res.status(400).json({ message: "Type a film or series to search for." });
    }

    const url = `https://api.themoviedb.org/3/search/multi?api_key=${process.env.TMDB_API_KEY}&query=${encodeURIComponent(query)}`;
    const response = await fetch(url);

    if (!response.ok) {
      return res.status(502).json({ message: "TMDB did not respond. Check your API key." });
    }

    const data = await response.json();

    const results = (data.results || [])
      .filter((item) => item.media_type === "movie" || item.media_type === "tv")
      .slice(0, 10);

    let imported = 0;

    for (const item of results) {
      const date = item.release_date || item.first_air_date || "";
      const genres = (item.genre_ids || [])
        .map((id) => TMDB_GENRES[id])
        .filter(Boolean)
        .join(", ");

      const [result] = await db.query(
        `INSERT IGNORE INTO titles (tmdb_id, title, type, year, genres, overview, poster_url)
         VALUES (?, ?, ?, ?, ?, ?, ?)`,
        [
          item.id,
          item.title || item.name,
          item.media_type === "movie" ? "film" : "series",
          date ? Number(date.slice(0, 4)) : null,
          genres || null,
          item.overview || null,
          item.poster_path ? `https://image.tmdb.org/t/p/w500${item.poster_path}` : null
        ]
      );

      imported += result.affectedRows;
    }

    res.json({ message: `Imported ${imported} new title(s) from TMDB.` });
  } catch (error) {
    console.error("Error importing from TMDB:", error);
    res.status(500).json({ message: "Failed to import from TMDB" });
  }
});

/* ---------- DASHBOARD ---------- */

const REPORT_SELECT = `
  SELECT rp.id, rp.reason, rp.status, rp.created_at, rp.review_id,
         t.title, u.username AS reported_by
  FROM reports rp
  JOIN reviews r ON r.id = rp.review_id
  JOIN titles t ON t.id = r.title_id
  JOIN users u ON u.id = rp.reporter_id
`;

// GET: Totals and latest reports
router.get("/stats", async (req, res) => {
  try {
    const [[counts]] = await db.query(`
      SELECT
        (SELECT COUNT(*) FROM users) AS users,
        (SELECT COUNT(*) FROM titles) AS titles,
        (SELECT COUNT(*) FROM reviews) AS reviews,
        (SELECT COUNT(*) FROM reports WHERE status = 'open') AS open_reports
    `);

    const [latestReports] = await db.query(
      `${REPORT_SELECT} ORDER BY rp.created_at DESC LIMIT 5`
    );

    res.json({ counts, latestReports });
  } catch (error) {
    console.error("Error loading stats:", error);
    res.status(500).json({ message: "Failed to load dashboard" });
  }
});

/* ---------- USERS ---------- */

// GET: Load users (with optional search)
router.get("/users", async (req, res) => {
  try {
    const search = req.query.q ? `%${req.query.q}%` : "%";

    const [users] = await db.query(
      `SELECT id, username, email, display_name, role, status, created_at
       FROM users
       WHERE username LIKE ? OR display_name LIKE ? OR email LIKE ?
       ORDER BY id DESC`,
      [search, search, search]
    );

    res.json(users);
  } catch (error) {
    console.error("Error loading users:", error);
    res.status(500).json({ message: "Failed to load users" });
  }
});

// PATCH: Suspend or reactivate a user
router.patch("/users/:id/status", async (req, res) => {
  try {
    const id = Number(req.params.id);
    const { status } = req.body;

    if (status !== "active" && status !== "suspended") {
      return res.status(400).json({ message: "Invalid status." });
    }

    if (id === req.user.id) {
      return res.status(400).json({ message: "You cannot suspend your own account." });
    }

    await db.query("UPDATE users SET status = ? WHERE id = ?", [status, id]);

    res.json({ message: `User is now ${status}.` });
  } catch (error) {
    console.error("Error updating user:", error);
    res.status(500).json({ message: "Failed to update user" });
  }
});

// DELETE: Remove a user (their diary, reviews and lists are removed too)
router.delete("/users/:id", async (req, res) => {
  try {
    const id = Number(req.params.id);

    if (id === req.user.id) {
      return res.status(400).json({ message: "You cannot delete your own account." });
    }

    await db.query("DELETE FROM users WHERE id = ?", [id]);

    res.json({ message: "User deleted." });
  } catch (error) {
    console.error("Error deleting user:", error);
    res.status(500).json({ message: "Failed to delete user" });
  }
});

/* ---------- REVIEWS ---------- */

// GET: Load all reviews
router.get("/reviews", async (req, res) => {
  try {
    const [reviews] = await db.query(`
      SELECT r.id, r.rating, r.body, r.created_at, t.title, u.username
      FROM reviews r
      JOIN titles t ON t.id = r.title_id
      JOIN users u ON u.id = r.user_id
      ORDER BY r.created_at DESC
    `);

    res.json(reviews);
  } catch (error) {
    console.error("Error loading reviews:", error);
    res.status(500).json({ message: "Failed to load reviews" });
  }
});

// DELETE: Remove any review
router.delete("/reviews/:id", async (req, res) => {
  try {
    await db.query("DELETE FROM reviews WHERE id = ?", [Number(req.params.id)]);

    res.json({ message: "Review removed." });
  } catch (error) {
    console.error("Error removing review:", error);
    res.status(500).json({ message: "Failed to remove review" });
  }
});

/* ---------- REPORTS ---------- */

// GET: Load all reports (open first)
router.get("/reports", async (req, res) => {
  try {
    const [reports] = await db.query(
      `${REPORT_SELECT} ORDER BY rp.status = 'resolved', rp.created_at DESC`
    );

    res.json(reports);
  } catch (error) {
    console.error("Error loading reports:", error);
    res.status(500).json({ message: "Failed to load reports" });
  }
});

// PATCH: Mark a report as resolved
router.patch("/reports/:id/resolve", async (req, res) => {
  try {
    await db.query(
      "UPDATE reports SET status = 'resolved' WHERE id = ?",
      [Number(req.params.id)]
    );

    res.json({ message: "Report resolved." });
  } catch (error) {
    console.error("Error resolving report:", error);
    res.status(500).json({ message: "Failed to resolve report" });
  }
});

module.exports = router;
