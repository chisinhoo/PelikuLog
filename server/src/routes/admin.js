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

// The admin titles sorts
const TITLE_SORTS = {
  newest: "id DESC",
  oldest: "id ASC",
  title: "title ASC",
  year: "year IS NULL, year DESC, title ASC",
  "year-oldest": "year IS NULL, year ASC, title ASC"
};

// GET: Load titles (with optional search and type), plus how many there are of each type
router.get("/titles", async (req, res) => {
  try {
    const search = req.query.q ? `%${req.query.q}%` : "%";
    const type = ["film", "series"].includes(req.query.type) ? req.query.type : null;
    const limit = Math.min(2000, Math.max(1, Number(req.query.limit) || 50));

    let where = "WHERE title LIKE ?";
    const params = [search];

    if (type) {
      where += " AND type = ?";
      params.push(type);
    }

    const [titles] = await db.query(
      `SELECT * FROM titles ${where} ORDER BY ${TITLE_SORTS[req.query.sort] || TITLE_SORTS.newest} LIMIT ?`,
      [...params, limit]
    );

    // The numbers on the All, Films and Series tabs (for the same search)
    const [typeRows] = await db.query(
      "SELECT type, COUNT(*) AS total FROM titles WHERE title LIKE ? GROUP BY type",
      [search]
    );
    const counts = { all: 0, film: 0, series: 0 };
    typeRows.forEach((row) => {
      counts[row.type] = Number(row.total);
      counts.all += Number(row.total);
    });

    res.json({ titles, counts });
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


/* ---------- PELIKULOG LISTS ---------- */

// PATCH: Feature or unfeature one of my lists. Body: { featured: true or false }
// Only 3 lists can be featured at a time.
// Body: { rank: 1, 2 or 3 } or { rank: null } to unfeature. Only public PelikuLog lists.
router.patch("/lists/:id/feature", async (req, res) => {
  try {
    const listId = Number(req.params.id);
    const rank = req.body.rank === null ? null : Number(req.body.rank);

    if (rank !== null && ![1, 2, 3].includes(rank)) {
      return res.status(400).json({ message: "Pick a spot from 1 to 3." });
    }

    const [rows] = await db.query(
      "SELECT id FROM lists WHERE id = ? AND user_id = ? AND (? IS NULL OR is_public = 1)",
      [listId, req.user.id, rank]
    );
    if (rows.length === 0) {
      return res.status(404).json({ message: "Only your public lists can be featured." });
    }

    // Whichever list had this spot moves off it
    if (rank !== null) {
      await db.query("UPDATE lists SET featured_rank = NULL, is_featured = 0 WHERE featured_rank = ? AND id <> ?", [rank, listId]);
    }

    await db.query("UPDATE lists SET featured_rank = ?, is_featured = ? WHERE id = ?", [rank, rank !== null, listId]);

    res.json({ message: rank ? `Featured as #${rank}.` : "List unfeatured." });
  } catch (error) {
    console.error("Error featuring list:", error);
    res.status(500).json({ message: "Failed to feature the list" });
  }
});

// PATCH: Feature a member on the Community page in a spot from 1 to 4.
// Body: { rank: 1, 2, 3 or 4 } or { rank: null } to unfeature
router.patch("/users/:id/feature", async (req, res) => {
  try {
    const userId = Number(req.params.id);
    const rank = req.body.rank === null ? null : Number(req.body.rank);

    if (rank !== null && ![1, 2, 3, 4].includes(rank)) {
      return res.status(400).json({ message: "Pick a spot from 1 to 4." });
    }

    // Only members can be featured (not admins), and only active ones
    const [rows] = await db.query("SELECT id FROM users WHERE id = ? AND role = 'user' AND (? IS NULL OR status = 'active')", [userId, rank]);
    if (rows.length === 0) {
      return res.status(404).json({ message: "Only active members can be featured." });
    }

    // Whoever had this spot moves off it
    if (rank !== null) {
      await db.query("UPDATE users SET featured_rank = NULL, is_featured = 0 WHERE featured_rank = ? AND id <> ?", [rank, userId]);
    }

    await db.query("UPDATE users SET featured_rank = ?, is_featured = ? WHERE id = ?", [rank, rank !== null, userId]);

    res.json({ message: rank ? `Featured as #${rank} on Community.` : "Member unfeatured." });
  } catch (error) {
    console.error("Error featuring member:", error);
    res.status(500).json({ message: "Failed to feature the member" });
  }
});

/* ---------- LIST COMMENT REPORTS ---------- */

// GET: Reports on list comments, open ones first
router.get("/comment-reports", async (req, res) => {
  try {
    const [reports] = await db.query(`
      SELECT cr.id, cr.reason, cr.status, cr.created_at, cr.comment_id,
             c.body AS comment_body, author.username AS comment_author,
             l.id AS list_id, l.name AS list_name, u.username AS reported_by
      FROM list_comment_reports cr
      JOIN list_comments c ON c.id = cr.comment_id
      JOIN lists l ON l.id = c.list_id
      JOIN users author ON author.id = c.user_id
      JOIN users u ON u.id = cr.reporter_id
      ORDER BY cr.status = 'resolved', cr.created_at DESC
    `);

    res.json(reports);
  } catch (error) {
    console.error("Error loading comment reports:", error);
    res.status(500).json({ message: "Failed to load comment reports" });
  }
});

// PATCH: Mark a comment report as resolved (the comment stays)
router.patch("/comment-reports/:id/resolve", async (req, res) => {
  try {
    await db.query("UPDATE list_comment_reports SET status = 'resolved' WHERE id = ?", [Number(req.params.id)]);
    res.json({ message: "Report resolved." });
  } catch (error) {
    console.error("Error resolving comment report:", error);
    res.status(500).json({ message: "Failed to resolve report" });
  }
});

// DELETE: Remove a list comment (its reports go with it)
router.delete("/list-comments/:id", async (req, res) => {
  try {
    await db.query("DELETE FROM list_comments WHERE id = ?", [Number(req.params.id)]);
    res.json({ message: "Comment removed." });
  } catch (error) {
    console.error("Error removing list comment:", error);
    res.status(500).json({ message: "Failed to remove comment" });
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

/* ---------- DASHBOARD ---------- */

// Each report also brings the review it is about, so the admin can read it
const REPORT_SELECT = `
  SELECT rp.id, rp.reason, rp.status, rp.created_at, rp.review_id,
         t.title, u.username AS reported_by,
         r.body AS review_body, r.rating AS review_rating, r.has_spoilers,
         author.username AS review_author
  FROM reports rp
  JOIN reviews r ON r.id = rp.review_id
  JOIN titles t ON t.id = r.title_id
  JOIN users u ON u.id = rp.reporter_id
  JOIN users author ON author.id = r.user_id
`;

// GET: Totals and latest reports
router.get("/stats", async (req, res) => {
  try {
    const [[counts]] = await db.query(`
      SELECT
        (SELECT COUNT(*) FROM users) AS users,
        (SELECT COUNT(*) FROM titles) AS titles,
        (SELECT COUNT(*) FROM reviews) AS reviews,
        (SELECT COUNT(*) FROM diary_entries WHERE status <> 'plan') AS diary_logs,
        (SELECT COUNT(*) FROM lists) AS lists,
        (SELECT COUNT(*) FROM reports WHERE status = 'open')
          + (SELECT COUNT(*) FROM list_comment_reports WHERE status = 'open') AS open_reports,
        (SELECT COUNT(*) FROM users WHERE status = 'suspended') AS suspended_users,
        (SELECT COUNT(*) FROM users WHERE created_at >= NOW() - INTERVAL 7 DAY) AS users_week,
        (SELECT COUNT(*) FROM reviews WHERE created_at >= NOW() - INTERVAL 7 DAY) AS reviews_week,
        (SELECT COUNT(*) FROM diary_entries WHERE status <> 'plan' AND created_at >= NOW() - INTERVAL 7 DAY) AS diary_logs_week
    `);

    const [latestReports] = await db.query(
      `${REPORT_SELECT} ORDER BY rp.created_at DESC LIMIT 5`
    );

    // Reviews and diary logs for each of the last 7 days (today included)
    const [dailyReviews] = await db.query(`
      SELECT DATE_FORMAT(created_at, '%Y-%m-%d') AS day, COUNT(*) AS total
      FROM reviews
      WHERE created_at >= CURDATE() - INTERVAL 6 DAY
      GROUP BY day
    `);

    const [dailyLogs] = await db.query(`
      SELECT DATE_FORMAT(created_at, '%Y-%m-%d') AS day, COUNT(*) AS total
      FROM diary_entries
      WHERE status <> 'plan' AND created_at >= CURDATE() - INTERVAL 6 DAY
      GROUP BY day
    `);

    // One entry per day, also for days with nothing (0)
    const activity = [];
    for (let i = 6; i >= 0; i -= 1) {
      const date = new Date();
      date.setDate(date.getDate() - i);
      const day = date.toLocaleDateString("en-CA"); // e.g. 2026-12-01

      const reviews = dailyReviews.find((row) => row.day === day);
      const logs = dailyLogs.find((row) => row.day === day);

      activity.push({
        day,
        reviews: reviews ? Number(reviews.total) : 0,
        logs: logs ? Number(logs.total) : 0
      });
    }

    const [newestUsers] = await db.query(`
      SELECT id, username, display_name, created_at
      FROM users
      WHERE role = 'user'
      ORDER BY created_at DESC, id DESC
      LIMIT 5
    `);

    const [latestReviews] = await db.query(`
      SELECT r.id, r.rating, r.body, r.created_at, t.title, u.username
      FROM reviews r
      JOIN titles t ON t.id = r.title_id
      JOIN users u ON u.id = r.user_id
      ORDER BY r.created_at DESC, r.id DESC
      LIMIT 5
    `);

    const [mostLogged] = await db.query(`
      SELECT t.id, t.title, t.poster_url, COUNT(*) AS logs
      FROM diary_entries d
      JOIN titles t ON t.id = d.title_id
      WHERE d.status <> 'plan'
      GROUP BY t.id
      ORDER BY logs DESC, t.title ASC
      LIMIT 5
    `);

    // Every member's rating counts once: their review's stars, or their log's stars
    // when they didn't review it. Only titles with 2 or more ratings, so one rating can't top the list.
    const [highestRated] = await db.query(`
      SELECT t.id, t.title, t.poster_url, ROUND(AVG(x.rating), 1) AS avg_rating, COUNT(*) AS rating_count
      FROM (
        SELECT r.title_id, r.rating FROM reviews r
        UNION ALL
        SELECT d.title_id, d.rating FROM diary_entries d
        WHERE d.rating IS NOT NULL
          AND NOT EXISTS (SELECT 1 FROM reviews r2 WHERE r2.title_id = d.title_id AND r2.user_id = d.user_id)
      ) x
      JOIN titles t ON t.id = x.title_id
      GROUP BY t.id
      HAVING rating_count >= 2
      ORDER BY avg_rating DESC, rating_count DESC
      LIMIT 5
    `);

    const [statusRows] = await db.query(
      "SELECT status, COUNT(*) AS total FROM diary_entries GROUP BY status"
    );
    const diaryStatus = { plan: 0, watching: 0, completed: 0 };
    statusRows.forEach((row) => { diaryStatus[row.status] = Number(row.total); });

    const [typeRows] = await db.query("SELECT type, COUNT(*) AS total FROM titles GROUP BY type");
    const titleTypes = { film: 0, series: 0 };
    typeRows.forEach((row) => { titleTypes[row.type] = Number(row.total); });

    res.json({
      counts, latestReports, activity, newestUsers, latestReviews,
      mostLogged, highestRated, diaryStatus, titleTypes
    });
  } catch (error) {
    console.error("Error loading stats:", error);
    res.status(500).json({ message: "Failed to load dashboard" });
  }
});

/* ---------- USERS ---------- */

// GET: Load users (with optional search and status), plus how many are active and suspended
router.get("/users", async (req, res) => {
  try {
    const search = req.query.q ? `%${req.query.q}%` : "%";
    const status = ["active", "suspended"].includes(req.query.status) ? req.query.status : null;

    let where = "WHERE (username LIKE ? OR display_name LIKE ? OR email LIKE ?)";
    const params = [search, search, search];

    if (status) {
      where += " AND status = ?";
      params.push(status);
    }

    const [users] = await db.query(
      `SELECT id, username, email, display_name, avatar_url, role, status, is_featured, featured_rank, created_at,
         (SELECT COUNT(*) FROM diary_entries d WHERE d.user_id = users.id AND d.status <> 'plan') AS log_count,
         (SELECT COUNT(*) FROM reviews r WHERE r.user_id = users.id) AS review_count
       FROM users
       ${where}
       ORDER BY created_at ${req.query.sort === "oldest" ? "ASC" : "DESC"}, id`,
      params
    );

    // Most active: the most logs and reviews together first
    if (req.query.sort === "active") {
      users.sort((a, b) => (b.log_count + b.review_count) - (a.log_count + a.review_count));
    }

    // The numbers on the All, Active and Suspended tabs (for the same search)
    const [statusRows] = await db.query(
      `SELECT status, COUNT(*) AS total FROM users
       WHERE username LIKE ? OR display_name LIKE ? OR email LIKE ?
       GROUP BY status`,
      [search, search, search]
    );
    const counts = { all: 0, active: 0, suspended: 0 };
    statusRows.forEach((row) => {
      counts[row.status] = Number(row.total);
      counts.all += Number(row.total);
    });

    const [[{ featured }]] = await db.query("SELECT COUNT(*) AS featured FROM users WHERE is_featured = 1");
    counts.featured = Number(featured);

    res.json({ users, counts });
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

// GET: Load reviews (search by title, author or review text)
router.get("/reviews", async (req, res) => {
  try {
    const search = req.query.q ? `%${req.query.q}%` : "%";
    let where = "WHERE (t.title LIKE ? OR u.username LIKE ? OR r.body LIKE ?)";
    const params = [search, search, search];

    // Rating: one exact star rating, from 0.5 to 5 in half stars
    const rating = Number(req.query.rating);
    if (rating >= 0.5 && rating <= 5 && Number.isInteger(rating * 2)) {
      where += " AND r.rating = ?";
      params.push(rating);
    }

    const [reviews] = await db.query(`
      SELECT r.id, r.rating, r.body, r.created_at, t.title, u.username
      FROM reviews r
      JOIN titles t ON t.id = r.title_id
      JOIN users u ON u.id = r.user_id
      ${where}
      ORDER BY r.created_at ${req.query.sort === "oldest" ? "ASC" : "DESC"}, r.id
    `, params);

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
