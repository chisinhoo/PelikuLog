const express = require("express");
const router = express.Router();
const db = require("../config/db");
const { tmdb, image, typeOf, saveItems, GENRE_NAMES } = require("../utils/tmdb");

// Ratings from logs where the member didn't also write a review
// (when they did, their review's rating counts instead)
const LOG_ONLY_SQL = `FROM diary_entries d
  WHERE d.title_id = t.id AND d.rating IS NOT NULL
  AND NOT EXISTS (SELECT 1 FROM reviews r2 WHERE r2.title_id = d.title_id AND r2.user_id = d.user_id)`;

// A title's PelikuLog rating out of 5. Every member's rating counts once:
// their review's rating, or the rating they gave when they logged it.
const RATING_SQL = `(
  ((SELECT COALESCE(SUM(r.rating), 0) FROM reviews r WHERE r.title_id = t.id)
    + (SELECT COALESCE(SUM(d.rating), 0) ${LOG_ONLY_SQL}))
  / NULLIF((SELECT COUNT(*) FROM reviews r WHERE r.title_id = t.id)
    + (SELECT COUNT(*) ${LOG_ONLY_SQL}), 0)
)`;

// A title's score out of 5: its PelikuLog rating, or half its TMDB rating
// when nobody has rated it on PelikuLog yet
const SCORE_SQL = `COALESCE(${RATING_SQL}, t.tmdb_rating / 2)`;

// How many PelikuLog ratings a title has, and their total
const RATING_COUNT_SQL = `((SELECT COUNT(*) FROM reviews r WHERE r.title_id = t.id)
  + (SELECT COUNT(*) ${LOG_ONLY_SQL}))`;
const RATING_SUM_SQL = `((SELECT COALESCE(SUM(r.rating), 0) FROM reviews r WHERE r.title_id = t.id)
  + (SELECT COALESCE(SUM(d.rating), 0) ${LOG_ONLY_SQL}))`;

// The order for Highest and Lowest rated: a weighted rating.
// Every title starts with 3 "pretend" ratings at its TMDB score (3.5 without one),
// then real PelikuLog ratings are added. 1 review barely moves it; many reviews decide it.
// Titles with no ratings and no TMDB score go last.
const RANK_SQL = `(CASE
  WHEN ${RATING_COUNT_SQL} = 0 AND t.tmdb_rating IS NULL THEN NULL
  ELSE (${RATING_SUM_SQL} + 3 * COALESCE(t.tmdb_rating / 2, 3.5)) / (${RATING_COUNT_SQL} + 3)
END)`;

// How far back "popular" looks: this week, this month or this year
const PERIODS = { week: "7 DAY", month: "1 MONTH", year: "1 YEAR" };

// Average rating, review count and log count are worked out from other tables.
// With a period, only the logs from that period are counted.
function titleFields(period) {
  const since = PERIODS[period] ? ` AND d.created_at >= NOW() - INTERVAL ${PERIODS[period]}` : "";

  return `
  t.*,
  ROUND(${RATING_SQL}, 1) AS avg_rating,
  (SELECT COUNT(*) FROM reviews r WHERE r.title_id = t.id) AS review_count,
  (SELECT COUNT(*) FROM diary_entries d WHERE d.title_id = t.id${since}) AS log_count
`;
}

const TITLE_FIELDS = titleFields();

const SORTS = {
  // Titles with the same number of logs: the most popular on TMDB first
  popular: "log_count DESC, t.tmdb_popularity IS NULL, t.tmdb_popularity DESC, t.id ASC",
  // Ties: more ratings first, then the higher (or lower) TMDB score, then the more popular
  rating: `(${RANK_SQL}) IS NULL, (${RANK_SQL}) DESC, ${RATING_COUNT_SQL} DESC, t.tmdb_rating DESC, t.tmdb_popularity DESC, t.id ASC`,
  lowest: `(${RANK_SQL}) IS NULL, (${RANK_SQL}) ASC, ${RATING_COUNT_SQL} DESC, t.tmdb_rating ASC, t.tmdb_popularity DESC, t.id ASC`,
  newest: "t.year DESC, t.id DESC",
  oldest: "t.year ASC, t.id ASC",
  title: "t.title ASC"
};

/* ---------- TMDB HELPERS ---------- */

// Remembers TMDB answers for a few hours so pages stay fast
const cache = new Map();

async function remember(key, hours, load) {
  const saved = cache.get(key);

  if (saved && Date.now() - saved.time < hours * 60 * 60 * 1000) {
    return saved.value;
  }

  const value = await load();
  cache.set(key, { time: Date.now(), value });
  return value;
}

// Keeps TMDB's own rating out of 10, with one decimal: 8.43 -> 8.4
function toTen(voteAverage) {
  return voteAverage ? Math.round(voteAverage * 10) / 10 : null;
}

// Loads saved TMDB results from our database in TMDB's order. This runs every time,
// so PelikuLog ratings are always up to date. Each title also gets its backdrop and TMDB rating.
async function rowsFor(items, mediaType) {
  if (items.length === 0) return [];

  const pairs = items.map((item) => [item.id, typeOf(item.media_type || mediaType)]);
  const [rows] = await db.query(
    `SELECT ${TITLE_FIELDS} FROM titles t WHERE (t.tmdb_id, t.type) IN (?)`,
    [pairs]
  );

  return items
    .map((item) => {
      const type = typeOf(item.media_type || mediaType);
      const row = rows.find((r) => r.tmdb_id === item.id && r.type === type);

      return row && {
        ...row,
        backdrop_url: image(item.backdrop_path, "w1280"),
        tmdb_rating: toTen(item.vote_average)
      };
    })
    .filter(Boolean);
}

/* ---------- CATALOG ---------- */

// Searches TMDB and saves the matches, so titles we don't have yet show up.
// Each search is remembered for 6 hours. Without TMDB, we just search our own catalog.
async function addFromTmdb(query) {
  try {
    await remember(`search-${query.toLowerCase()}`, 6, async () => {
      const data = await tmdb("search/multi", { query });
      const items = (data.results || [])
        .filter((item) => ["movie", "tv"].includes(item.media_type) && item.poster_path)
        .slice(0, 10);

      await saveItems(items);
      return true;
    });
  } catch (error) {
    console.error("TMDB search skipped:", error.message);
  }
}

// GET: Load titles with search, filters, sorting and pages
// Example: /api/titles?q=dune&genre=Sci-Fi&type=film&year=2024&sort=rating&page=1
// (year can also be a decade, like year=1990s)
router.get("/", async (req, res) => {
  try {
    const { q, genre, type, year, rating, period, sort = "popular" } = req.query;
    const page = Math.max(1, Number(req.query.page) || 1);
    const limit = Math.min(50, Math.max(1, Number(req.query.limit) || 18));

    // Not in our catalog yet? Ask TMDB first and save what it finds
    // (suggest=1 is the search box's quick suggestions: our catalog only, so it's instant)
    if (q && q.trim().length >= 2 && page === 1 && !req.query.suggest) {
      await addFromTmdb(q.trim());
    }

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

    if (/^\d{4}s$/.test(year || "")) {
      // A decade, e.g. 1990s
      where += " AND t.year BETWEEN ? AND ?";
      params.push(Number(year.slice(0, 4)), Number(year.slice(0, 4)) + 9);
    } else if (/^\d{4}$/.test(year || "")) {
      // One year, e.g. 2024
      where += " AND t.year = ?";
      params.push(Number(year));
    }

    if (rating) {
      where += ` AND (${SCORE_SQL}) >= ?`;
      params.push(Number(rating));
    }

    const [countRows] = await db.query(
      `SELECT COUNT(*) AS total FROM titles t ${where}`,
      params
    );

    const [titles] = await db.query(
      `SELECT ${titleFields(period)} FROM titles t ${where}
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

/* ---------- HOME PAGE (from TMDB) ---------- */

const HOME_LISTS = {
  "popular-films": { path: "trending/movie/week", media: "movie" },
  "popular-series": { path: "trending/tv/week", media: "tv" },
  "top-films": { path: "movie/top_rated", media: "movie" },
  "top-series": { path: "tv/top_rated", media: "tv" },
  // Highly rated films that not many people have rated yet
  "hidden-gems": {
    path: "discover/movie",
    media: "movie",
    params: { sort_by: "vote_average.desc", "vote_average.gte": 7.3, "vote_count.gte": 300, "vote_count.lte": 2500 }
  },
  // The highest rated films made in the Philippines
  "pinoy": {
    path: "discover/movie",
    media: "movie",
    params: { with_origin_country: "PH", sort_by: "vote_average.desc", "vote_count.gte": 15 }
  }
};

// GET: One home page list, 10 titles. Example: /api/titles/home/popular-films
router.get("/home/:list", async (req, res) => {
  try {
    const list = HOME_LISTS[req.params.list];

    if (!list) {
      return res.status(404).json({ message: "Unknown list." });
    }

    const items = await remember(req.params.list, 6, async () => {
      const data = await tmdb(list.path, list.params);
      const found = (data.results || []).filter((item) => item.poster_path).slice(0, 10);
      await saveItems(found, list.media);
      return found;
    });

    // Loaded fresh every time, so new PelikuLog reviews show right away
    res.json(await rowsFor(items, list.media));
  } catch (error) {
    console.error("Error loading home list:", error);
    res.status(500).json({ message: error.message || "Failed to load list" });
  }
});

// TMDB's genre numbers for the Browse genres (series use a few different ones,
// and TMDB has no Horror, Music, Romance or Thriller for series)
const TMDB_GENRES = {
  movie: {
    Action: 28, Adventure: 12, Animation: 16, Comedy: 35, Crime: 80, Documentary: 99,
    Drama: 18, Family: 10751, Fantasy: 14, Horror: 27, Music: 10402, Mystery: 9648,
    Romance: 10749, "Sci-Fi": 878, Thriller: 53
  },
  tv: {
    Action: 10759, Adventure: 10759, Animation: 16, Comedy: 35, Crime: 80, Documentary: 99,
    Drama: 18, Family: 10751, Fantasy: 10765, Mystery: 9648, "Sci-Fi": 10765
  }
};

// Trending and top rated lists can't be filtered, so with a filter
// we ask TMDB's discover search for the same kind of list
const DISCOVER_SORTS = {
  "popular-films": { sort_by: "popularity.desc" },
  "popular-series": { sort_by: "popularity.desc" },
  "top-films": { sort_by: "vote_average.desc", "vote_count.gte": 300 },
  "top-series": { sort_by: "vote_average.desc", "vote_count.gte": 300 }
};

// The TMDB request for a list, with the Genre and Year filters added.
// Returns null when the genre doesn't exist for that list (e.g. Horror series).
function listRequest(name, list, genre, year) {
  if (!genre && !year) {
    return { path: list.path, params: list.params || {} };
  }

  const params = { ...(list.params || DISCOVER_SORTS[name]) };

  if (genre) {
    const id = TMDB_GENRES[list.media][genre];
    if (!id) return null;
    params.with_genres = id;
  }

  if (/^\d{4}s?$/.test(year)) {
    // One year (2024) or a decade (1990s)
    const from = Number(year.slice(0, 4));
    const to = year.endsWith("s") ? from + 9 : from;
    const field = list.media === "tv" ? "first_air_date" : "primary_release_date";
    params[`${field}.gte`] = `${from}-01-01`;
    params[`${field}.lte`] = `${to}-12-31`;
  }

  return { path: `discover/${list.media}`, params };
}

// Browse shows 18 titles per page (6 per row, 3 rows). TMDB pages have 20 and stop at page 20.
const LIST_PAGE_SIZE = 18;
const TMDB_PAGE_SIZE = 20;
const TMDB_MAX_RESULTS = 400;

// GET: A whole home list for the Browse page, 18 titles per page
// Example: /api/titles/collection/top-films?page=2
router.get("/collection/:name", async (req, res) => {
  try {
    const name = req.params.name;
    const list = HOME_LISTS[name];

    if (!list) {
      return res.status(404).json({ message: "Unknown list." });
    }

    const maxPages = Math.ceil(TMDB_MAX_RESULTS / LIST_PAGE_SIZE);
    const page = Math.min(maxPages, Math.max(1, Number(req.query.page) || 1));
    const genre = String(req.query.genre || "");
    const year = String(req.query.year || "");
    const request = listRequest(name, list, genre, year);

    // A genre TMDB doesn't have for this list: nothing to show
    if (!request) {
      return res.json({ titles: [], total: 0, page: 1, pages: 1 });
    }

    // One TMDB page (20 results), remembered for 6 hours
    function tmdbPage(number) {
      return remember(`collection-${name}-${genre}-${year}-${number}`, 6, async () => {
        const data = await tmdb(request.path, { ...request.params, page: number });
        const results = data.results || [];
        await saveItems(results.filter((item) => item.poster_path), list.media);
        return { results, total: Math.min(data.total_results || 0, TMDB_MAX_RESULTS) };
      });
    }

    // This page's 18 results can start on one TMDB page and end on the next
    const start = (page - 1) * LIST_PAGE_SIZE;
    const firstPage = Math.floor(start / TMDB_PAGE_SIZE) + 1;
    const lastPage = Math.floor((start + LIST_PAGE_SIZE - 1) / TMDB_PAGE_SIZE) + 1;

    const first = await tmdbPage(firstPage);
    const second = lastPage !== firstPage && lastPage <= TMDB_MAX_RESULTS / TMDB_PAGE_SIZE
      ? await tmdbPage(lastPage)
      : { results: [] };

    const offset = start - (firstPage - 1) * TMDB_PAGE_SIZE;
    const items = [...first.results, ...second.results]
      .slice(offset, offset + LIST_PAGE_SIZE)
      .filter((item) => item.poster_path);

    // Loaded fresh every time, so new PelikuLog reviews show right away
    const titles = await rowsFor(items, list.media);

    res.json({
      titles,
      total: first.total,
      page,
      pages: Math.max(1, Math.ceil(first.total / LIST_PAGE_SIZE))
    });
  } catch (error) {
    console.error("Error loading collection:", error);
    res.status(500).json({ message: error.message || "Failed to load list" });
  }
});

// GET: Featured of the Day (a different trending title every day)
router.get("/featured", async (req, res) => {
  try {
    const today = new Date().toISOString().slice(0, 10);

    const item = await remember(`featured-${today}`, 24, async () => {
      const data = await tmdb("trending/all/day");
      const items = (data.results || [])
        .filter((item) => ["movie", "tv"].includes(item.media_type) && item.backdrop_path && item.overview)
        .slice(0, 10);

      if (items.length === 0) return null;

      const dayNumber = Math.floor(Date.now() / (24 * 60 * 60 * 1000));
      const pick = items[dayNumber % items.length];
      await saveItems([pick]);
      return pick;
    });

    if (!item) {
      return res.json(null);
    }

    // Loaded fresh every time, so a new PelikuLog rating shows right away
    const [title] = await rowsFor([item]);
    res.json(title || null);
  } catch (error) {
    console.error("Error loading featured title:", error);
    res.status(500).json({ message: error.message || "Failed to load featured title" });
  }
});

// GET: Posters for the log in and create account pages
// (popular, new and top rated films mixed together)
router.get("/showcase", async (req, res) => {
  try {
    const posters = await remember("showcase", 6, async () => {
      const lists = await Promise.all(
        ["movie/popular", "movie/now_playing", "movie/top_rated"].map((path) => tmdb(path))
      );

      const seen = new Set();
      const result = [];

      for (let i = 0; i < 20; i++) {
        for (const list of lists) {
          const item = (list.results || [])[i];

          if (item && item.poster_path && !seen.has(item.id)) {
            seen.add(item.id);
            result.push(image(item.poster_path, "w342"));
          }
        }
      }

      return result.slice(0, 32);
    });

    res.json(posters);
  } catch (error) {
    // No TMDB? Use posters we already have.
    console.error("Error loading showcase:", error.message);
    const [rows] = await db.query(
      "SELECT poster_url FROM titles WHERE poster_url IS NOT NULL ORDER BY RAND() LIMIT 32"
    );
    res.json(rows.map((row) => row.poster_url));
  }
});

/* ---------- ONE TITLE ---------- */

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

// Crew jobs shown on the title page, in this order
const CREW_JOBS = [
  "Director", "Screenplay", "Writer", "Story", "Novel", "Producer", "Executive Producer",
  "Original Music Composer", "Director of Photography", "Editor", "Casting"
];

// GET: Backdrop, director, cast, crew and details from TMDB for the title page
router.get("/:id/details", async (req, res) => {
  try {
    const [rows] = await db.query(
      "SELECT id, tmdb_id, type FROM titles WHERE id = ?",
      [Number(req.params.id)]
    );
    const title = rows[0];

    if (!title) {
      return res.status(404).json({ message: "Title not found." });
    }

    // Titles added by hand have no TMDB details
    if (!title.tmdb_id) {
      return res.json(null);
    }

    const media = title.type === "series" ? "tv" : "movie";

    const details = await remember(`details-${media}-${title.tmdb_id}`, 24, async () => {
      const d = await tmdb(`${media}/${title.tmdb_id}`, { append_to_response: "credits" });
      const crew = (d.credits && d.credits.crew) || [];
      const cast = (d.credits && d.credits.cast) || [];
      const namesFor = (job) => [...new Set(crew.filter((p) => p.job === job).map((p) => p.name))];

      return {
        backdrop_url: image(d.backdrop_path, "w1280"),
        tagline: d.tagline || null,
        directed_label: media === "tv" ? "Created by" : "Directed by",
        directors: media === "tv" ? (d.created_by || []).map((p) => p.name) : namesFor("Director"),
        runtime: d.runtime || (d.episode_run_time || [])[0] || null,
        tmdb_rating: toTen(d.vote_average),
        tmdb_votes: d.vote_count || 0,
        release_date: d.release_date || d.first_air_date || null,
        genres: [...new Set((d.genres || [])
          .flatMap((g) => (GENRE_NAMES[g.name] || g.name).split(", ")))],
        cast: cast.slice(0, 24).map((p) => ({
          name: p.name,
          character: p.character || (p.roles && p.roles[0] && p.roles[0].character) || "",
          photo: image(p.profile_path, "w185")
        })),
        crew: CREW_JOBS
          .map((job) => ({ job, names: namesFor(job) }))
          .filter((group) => group.names.length > 0),
        facts: [
          ["Release date", d.release_date || d.first_air_date],
          ["Status", d.status],
          ["Seasons", d.number_of_seasons],
          ["Episodes", d.number_of_episodes],
          ["Country", (d.production_countries || []).map((c) => c.name).join(", ")],
          ["Language", (d.spoken_languages || []).map((l) => l.english_name).join(", ")],
          ["Studio", (d.production_companies || []).slice(0, 3).map((c) => c.name).join(", ")],
          ["Network", (d.networks || []).map((n) => n.name).join(", ")]
        ]
          .filter(([, value]) => value)
          .map(([label, value]) => ({ label, value: String(value) }))
      };
    });

    res.json(details);
  } catch (error) {
    console.error("Error loading title details:", error);
    res.status(500).json({ message: error.message || "Failed to load details" });
  }
});

module.exports = router;
