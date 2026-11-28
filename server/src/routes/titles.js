const express = require("express");
const router = express.Router();
const db = require("../config/db");
const { saveTmdbItem } = require("../utils/tmdb");

// Average rating, review count and log count are worked out from other tables
const TITLE_FIELDS = `
  t.*,
  (SELECT ROUND(AVG(r.rating), 1) FROM reviews r WHERE r.title_id = t.id) AS avg_rating,
  (SELECT COUNT(*) FROM reviews r WHERE r.title_id = t.id) AS review_count,
  (SELECT COUNT(*) FROM diary_entries d WHERE d.title_id = t.id) AS log_count
`;

const SORTS = {
  popular: "log_count DESC, t.id ASC",
  rating: "avg_rating DESC, t.id ASC",
  newest: "t.year DESC, t.id DESC",
  oldest: "t.year ASC, t.id ASC",
  title: "t.title ASC"
};

// TMDB lists we show on the home page
const TMDB_LISTS = {
  popular: "trending/all/week",
  top_rated: "movie/top_rated"
};

// Remembers each list for 6 hours so we don't call TMDB on every visit
const cache = {};
const SIX_HOURS = 6 * 60 * 60 * 1000;

// GET: Popular this week or top rated, from TMDB
// Example: /api/titles/tmdb/popular
router.get("/tmdb/:list", async (req, res) => {
  try {
    const listName = req.params.list;
    const path = TMDB_LISTS[listName];

    if (!path) {
      return res.status(404).json({ message: "Unknown list." });
    }

    if (!process.env.TMDB_API_KEY) {
      return res.status(400).json({ message: "Add TMDB_API_KEY to server/.env first." });
    }

    const saved = cache[listName];
    if (saved && Date.now() - saved.time < SIX_HOURS) {
      return res.json(saved.titles);
    }

    const response = await fetch(
      `https://api.themoviedb.org/3/${path}?api_key=${process.env.TMDB_API_KEY}`
    );

    if (!response.ok) {
      return res.status(502).json({ message: "TMDB did not respond." });
    }

    const data = await response.json();

    // Keep films and series only (trending can include people)
    const items = (data.results || [])
      .filter((item) => item.media_type !== "person")
      .slice(0, 6);

    // Save any titles we don't have yet
    for (const item of items) {
      await saveTmdbItem(item, item.media_type || "movie");
    }

    const tmdbIds = items.map((item) => item.id);

    if (tmdbIds.length === 0) {
      return res.json([]);
    }

    // Load them from our database, in TMDB's order
    const [titles] = await db.query(
      `SELECT ${TITLE_FIELDS} FROM titles t
       WHERE t.tmdb_id IN (?)
       ORDER BY FIELD(t.tmdb_id, ?)`,
      [tmdbIds, tmdbIds]
    );

    cache[listName] = { time: Date.now(), titles };
    res.json(titles);
  } catch (error) {
    console.error("Error loading TMDB list:", error);
    res.status(500).json({ message: "Failed to load list from TMDB" });
  }
});

// GET: Load titles with search, filters, sorting and pages
// Example: /api/titles?q=dune&genre=Sci-Fi&type=film&decade=2020&sort=rating&page=1
router.get("/", async (req, res) => {
  try {
    const { q, genre, type, decade, rating, sort = "popular" } = req.query;
    const page = Math.max(1, Number(req.query.page) || 1);
    const limit = Math.min(50, Math.max(1, Number(req.query.limit) || 18));

    let where = " WHERE 1 = 1";
    const params = [];

    if (q) {
      where += " AND t.title LIKE ?";
      params.push(`%${q}%`);
    }

    if (genre) {
      where += " AND t.genres LIKE ?";
      params.push(`%${genre}%`);
    }

    if (type === "film" || type === "series") {
      where += " AND t.type = ?";
      params.push(type);
    }

    if (decade) {
      where += " AND t.year BETWEEN ? AND ?";
      params.push(Number(decade), Number(decade) + 9);
    }

    if (rating) {
      where += " AND (SELECT AVG(r.rating) FROM reviews r WHERE r.title_id = t.id) >= ?";
      params.push(Number(rating));
    }

    const [countRows] = await db.query(
      `SELECT COUNT(*) AS total FROM titles t ${where}`,
      params
    );

    const [titles] = await db.query(
      `SELECT ${TITLE_FIELDS} FROM titles t ${where}
       ORDER BY ${SORTS[sort] || SORTS.popular}
       LIMIT ? OFFSET ?`,
      [...params, limit, (page - 1) * limit]
    );

    const total = countRows[0].total;

    res.json({
      titles,
      total,
      page,
      pages: Math.max(1, Math.ceil(total / limit))
    });
  } catch (error) {
    console.error("Error loading titles:", error);
    res.status(500).json({ message: "Failed to load titles" });
  }
});

// GET: Load one title
router.get("/:id", async (req, res) => {
  try {
    const [titles] = await db.query(
      `SELECT ${TITLE_FIELDS} FROM titles t WHERE t.id = ?`,
      [Number(req.params.id)]
    );

    if (titles.length === 0) {
      return res.status(404).json({ message: "Title not found." });
    }

    res.json(titles[0]);
  } catch (error) {
    console.error("Error loading title:", error);
    res.status(500).json({ message: "Failed to load title" });
  }
});

module.exports = router;
