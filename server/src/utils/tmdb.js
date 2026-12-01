const db = require("../config/db");

// TMDB genre numbers and their names (films and series)
const GENRES = {
  28: "Action", 12: "Adventure", 16: "Animation", 35: "Comedy", 80: "Crime",
  99: "Documentary", 18: "Drama", 10751: "Family", 14: "Fantasy", 36: "History",
  27: "Horror", 10402: "Music", 9648: "Mystery", 10749: "Romance", 878: "Sci-Fi",
  53: "Thriller", 10752: "War", 37: "Western", 10759: "Action", 10765: "Sci-Fi",
  10762: "Kids", 10763: "News", 10764: "Reality", 10766: "Soap", 10767: "Talk",
  10768: "War"
};

// TMDB genre names that we shorten to match the Browse filters
const GENRE_NAMES = {
  "Science Fiction": "Sci-Fi",
  "Sci-Fi & Fantasy": "Sci-Fi, Fantasy",
  "Action & Adventure": "Action, Adventure",
  "War & Politics": "War"
};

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

// Builds a full TMDB image link, e.g. image("/abc.jpg", "w500")
function image(path, size = "w500") {
  return path ? `https://image.tmdb.org/t/p/${size}${path}` : null;
}

// "movie" -> "film", "tv" -> "series"
function typeOf(mediaType) {
  return mediaType === "tv" ? "series" : "film";
}

// Saves TMDB results as titles. Titles we already have only get their TMDB rating and popularity updated.
async function saveItems(items, mediaType) {
  for (const item of items) {
    const media = item.media_type || mediaType;
    const date = item.release_date || item.first_air_date || "";
    const genres = [...new Set((item.genre_ids || []).map((id) => GENRES[id]).filter(Boolean))];

    await db.query(
      `INSERT INTO titles (tmdb_id, title, type, year, genres, overview, poster_url, tmdb_rating, tmdb_popularity)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)
       ON DUPLICATE KEY UPDATE tmdb_rating = VALUES(tmdb_rating), tmdb_popularity = VALUES(tmdb_popularity)`,
      [
        item.id,
        item.title || item.name,
        typeOf(media),
        date ? Number(date.slice(0, 4)) : null,
        genres.join(", ") || null,
        item.overview || null,
        image(item.poster_path),
        item.vote_average ? Math.round(item.vote_average * 10) / 10 : null,
        item.popularity || null
      ]
    );
  }
}

module.exports = { tmdb, image, typeOf, saveItems, GENRE_NAMES };
