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


/* ---------- TMDB ---------- */

// Calls the TMDB API and returns its JSON
async function tmdb(path, params = {}) {
  if (!process.env.TMDB_API_KEY) {
    throw new Error("Add TMDB_API_KEY to server/.env first.");
  }

  const query = new URLSearchParams({ api_key: process.env.TMDB_API_KEY, ...params });
  const response = await fetch(`https://api.themoviedb.org/3/${path}?${query}`);

  if (!response.ok) {
    throw new Error("TMDB did not respond. Check your API key.");
  }

  return response.json();
}

// TMDB genre names that we shorten to match the Browse filters
const GENRE_NAMES = {
  "Science Fiction": "Sci-Fi",
  "Sci-Fi & Fantasy": "Sci-Fi, Fantasy",
  "Action & Adventure": "Action, Adventure",
  "War & Politics": "War"
};

// GET: Search TMDB (nothing is saved yet)
router.get("/tmdb/search", async (req, res) => {
  try {
    const q = String(req.query.q || "").trim();

    if (!q) {
      return res.status(400).json({ message: "Type a film or series to search for." });
    }

    const data = await tmdb("search/multi", { query: q });

    const items = (data.results || [])
      .filter((item) => item.media_type === "movie" || item.media_type === "tv")
      .slice(0, 12);

    // Find which results are already in our catalog
    let savedIds = [];
    if (items.length > 0) {
      const [rows] = await db.query(
        "SELECT tmdb_id FROM titles WHERE tmdb_id IN (?)",
        [items.map((item) => item.id)]
      );
      savedIds = rows.map((row) => row.tmdb_id);
    }

    res.json(items.map((item) => {
      const date = item.release_date || item.first_air_date || "";

      return {
        tmdb_id: item.id,
        media_type: item.media_type,
        title: item.title || item.name,
        type: item.media_type === "movie" ? "film" : "series",
        year: date ? Number(date.slice(0, 4)) : null,
        poster_url: item.poster_path ? `https://image.tmdb.org/t/p/w185${item.poster_path}` : null,
        in_catalog: savedIds.includes(item.id)
      };
    }));
  } catch (error) {
    console.error("Error searching TMDB:", error);
    res.status(500).json({ message: error.message || "Failed to search TMDB" });
  }
});

// POST: Add one TMDB title to the catalog (with genres and runtime)
router.post("/tmdb/add", async (req, res) => {
  try {
    const tmdbId = Number(req.body.tmdb_id);
    const mediaType = req.body.media_type;

    if (!Number.isInteger(tmdbId) || (mediaType !== "movie" && mediaType !== "tv")) {
      return res.status(400).json({ message: "Invalid TMDB title." });
    }

    const item = await tmdb(`${mediaType}/${tmdbId}`);
    const title = item.title || item.name;
    const date = item.release_date || item.first_air_date || "";
    const genres = (item.genres || [])
      .map((genre) => GENRE_NAMES[genre.name] || genre.name)
      .join(", ");
    const runtime = item.runtime || (item.episode_run_time || [])[0] || null;

    const [result] = await db.query(
      `INSERT IGNORE INTO titles (tmdb_id, title, type, year, genres, runtime, overview, poster_url)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?)`,
      [
        tmdbId,
        title,
        mediaType === "movie" ? "film" : "series",
        date ? Number(date.slice(0, 4)) : null,
        genres || null,
        runtime,
        item.overview || null,
        item.poster_path ? `https://image.tmdb.org/t/p/w500${item.poster_path}` : null
      ]
    );

    if (result.affectedRows === 0) {
      return res.status(409).json({ message: `${title} is already in the catalog.` });
    }

    res.status(201).json({ message: `${title} was added to the catalog.` });
  } catch (error) {
    console.error("Error adding from TMDB:", error);
    res.status(500).json({ message: error.message || "Failed to add from TMDB" });
  }
});

module.exports = router;
