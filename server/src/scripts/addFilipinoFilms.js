// Adds popular and well-known Filipino films from TMDB straight into MySQL.
// Run it once from the server folder:  node src/scripts/addFilipinoFilms.js
require("dotenv").config();
const db = require("../config/db");
const { tmdb, saveItems } = require("../utils/tmdb");

async function main() {
  const [[before]] = await db.query("SELECT COUNT(*) AS total FROM titles");

  // 5 pages of the most popular, then 5 pages of the most voted (20 films per page)
  for (const sortBy of ["popularity.desc", "vote_count.desc"]) {
    for (let page = 1; page <= 5; page++) {
      const data = await tmdb("discover/movie", {
        with_origin_country: "PH",
        sort_by: sortBy,
        "vote_count.gte": 5,
        page
      });

      await saveItems((data.results || []).filter((item) => item.poster_path), "movie");
      console.log(`Saved ${sortBy} page ${page}`);
    }
  }

  const [[after]] = await db.query("SELECT COUNT(*) AS total FROM titles");
  console.log(`Done: ${after.total - before.total} new Filipino films were added.`);
}

main()
  .catch((error) => {
    console.error("Could not add Filipino films:", error.message);
    process.exitCode = 1;
  })
  .finally(() => db.end());
