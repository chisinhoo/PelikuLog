const db = require("../config/db");

// TMDB genre numbers and their names
const TMDB_GENRES = {
  28: "Action", 12: "Adventure", 16: "Animation", 35: "Comedy", 80: "Crime",
  99: "Documentary", 18: "Drama", 10751: "Family", 14: "Fantasy", 36: "History",
  27: "Horror", 10402: "Music", 9648: "Mystery", 10749: "Romance", 878: "Sci-Fi",
  53: "Thriller", 10752: "War", 37: "Western", 10759: "Action", 10765: "Sci-Fi",
  10762: "Kids", 10764: "Reality", 10768: "War"
};

// Saves one TMDB result into our titles table (skips it if it is already there)
async function saveTmdbItem(item, mediaType) {
  const date = item.release_date || item.first_air_date || "";
  const genres = (item.genre_ids || [])
    .map((id) => TMDB_GENRES[id])
    .filter(Boolean)
    .join(", ");

  await db.query(
    `INSERT IGNORE INTO titles (tmdb_id, title, type, year, genres, overview, poster_url)
     VALUES (?, ?, ?, ?, ?, ?, ?)`,
    [
      item.id,
      item.title || item.name,
      mediaType === "tv" ? "series" : "film",
      date ? Number(date.slice(0, 4)) : null,
      genres || null,
      item.overview || null,
      item.poster_path ? `https://image.tmdb.org/t/p/w500${item.poster_path}` : null
    ]
  );
}

module.exports = { saveTmdbItem };