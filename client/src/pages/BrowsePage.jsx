import { useEffect, useState } from "react";
import { useSearchParams } from "react-router-dom";
import api from "../services/api";
import PosterCard from "../components/PosterCard";
import Icon from "../components/Icon";
import { announceSearchResults } from "../utils/events";

const GENRES = [
  "Action", "Adventure", "Animation", "Comedy", "Crime", "Documentary", "Drama",
  "Family", "Fantasy", "Horror", "Music", "Mystery", "Romance", "Sci-Fi", "Thriller"
];
// Every year from now back to 2000, then older decades
const THIS_YEAR = new Date().getFullYear();
const YEARS = Array.from({ length: THIS_YEAR - 1999 }, (_, i) => String(THIS_YEAR - i));
const DECADES = ["1990s", "1980s", "1970s", "1960s", "1950s", "1940s", "1930s", "1920s"];

// Every star rating, from 5 down to half a star
const RATINGS = [5, 4.5, 4, 3.5, 3, 2.5, 2, 1.5, 1, 0.5];

function ratingName(stars) {
  if (stars === 5) return "5 stars";
  return `${stars} ${stars === 1 ? "star" : "stars"} and up`;
}

const PERIOD_NAMES = { all: "All time", year: "This year", month: "This month", week: "This week" };

// Names shown on the filter chips
const SORT_NAMES = {
  popular: "Most logged",
  rating: "Highest rated",
  lowest: "Lowest rated",
  newest: "Newest",
  oldest: "Oldest",
  title: "Title A to Z",
  "popular-films": "Popular films this week",
  "popular-series": "Popular series this week",
  "top-films": "Top rated films",
  "top-series": "Top rated series",
  "hidden-gems": "Hidden gems",
  pinoy: "Pelikulang Pinoy"
};

// These sorts load a whole list from TMDB instead of our own catalog
// (the same lists as the home page rows)
const COLLECTIONS = ["popular-films", "popular-series", "top-films", "top-series", "hidden-gems", "pinoy"];

// The page numbers to show: the first, the last and two on each side of this page.
// The pages in between become "...". Example for page 6 of 40: 1 ... 4 5 6 7 8 ... 40
function pageNumbers(page, pages) {
  const numbers = [];

  for (let number = 1; number <= pages; number += 1) {
    if (number === 1 || number === pages || Math.abs(number - page) <= 2) {
      numbers.push(number);
    } else if (numbers[numbers.length - 1] !== "...") {
      numbers.push("...");
    }
  }

  return numbers;
}

// One filter dropdown
function Filter({ label, value, onChange, children, width = "w-32", disabled = false }) {
  return (
    <select
      value={value}
      onChange={(e) => onChange(e.target.value)}
      aria-label={label}
      disabled={disabled}
      className={`${width} border-b border-line bg-transparent py-1 text-sm outline-none focus:border-lavender disabled:cursor-not-allowed disabled:opacity-40`}
    >
      {/* The name shows while nothing is picked, but it is not an option you can choose */}
      <option value="" disabled hidden>{label}</option>
      {children}
    </select>
  );
}

export default function BrowsePage() {
  // The filters live in the URL, e.g. /browse?genre=Drama&sort=rating
  const [searchParams, setSearchParams] = useSearchParams();
  const [result, setResult] = useState({ titles: [], total: 0, page: 1, pages: 1 });
  const [loading, setLoading] = useState(true);

  const q = searchParams.get("q") || "";
  const genre = searchParams.get("genre") || "";
  const year = searchParams.get("year") || "";
  const rating = searchParams.get("rating") || "";
  const type = searchParams.get("type") || "";
  const sort = searchParams.get("sort") || "";
  const period = searchParams.get("period") || "";
  const page = Number(searchParams.get("page")) || 1;
  const isList = COLLECTIONS.includes(sort);

  useEffect(() => {
    setLoading(true);

    const request = COLLECTIONS.includes(sort)
      ? api.get(`/titles/collection/${sort}`, { params: { genre, year, page } })
      : api.get("/titles", {
          params: { q, genre, year, rating, type, period, sort: sort || "popular", page }
        });

    request
      .then((response) => {
        setResult(response.data);
        if (q) announceSearchResults(q, response.data.total || 0);
      })
      .catch(console.error)
      .finally(() => setLoading(false));
  }, [q, genre, year, rating, type, sort, period, page]);

  // Changes one filter in the URL (and goes back to page 1)
  function setParam(key, value) {
    const next = new URLSearchParams(searchParams);

    if (value) {
      next.set(key, value);
    } else {
      next.delete(key);
    }

    if (key !== "page") {
      next.delete("page");
    }

    setSearchParams(next);
  }

  // Changes several filters at once (and goes back to page 1)
  function setParams(changes) {
    const next = new URLSearchParams(searchParams);

    Object.entries(changes).forEach(([key, value]) => {
      if (value) {
        next.set(key, value);
      } else {
        next.delete(key);
      }
    });

    next.delete("page");
    setSearchParams(next);
  }

  // Picks a sort. TMDB lists only use Genre and Year, so the other filters are cleared.
  function pickSort(value) {
    if (COLLECTIONS.includes(value)) {
      setParams({ sort: value, period: "", q: "", type: "", rating: "" });
    } else {
      setParams({ sort: value, period: "" });
    }
  }

  // The filters in use, shown as chips you can remove one by one
  const active = [
    q && { key: "q", label: `"${q}"` },
    genre && { key: "genre", label: genre },
    year && { key: "year", label: year },
    rating && { key: "rating", label: ratingName(Number(rating)) },
    period && { key: "period", label: `Popular: ${PERIOD_NAMES[period] || period}` },
    type && { key: "type", label: type === "film" ? "Films" : "Series" },
    sort && { key: "sort", label: SORT_NAMES[sort] || sort }
  ].filter(Boolean);

  return (
    <div className="page">
      <div className="flex flex-wrap items-baseline gap-x-3 gap-y-1">
        <h1 className="heading">Browse films and series</h1>
        <span className="text-sm text-muted">{result.total} titles</span>
      </div>

      <div className="mt-6 flex flex-wrap gap-4">
        <Filter label="Genre" value={genre} onChange={(v) => setParam("genre", v)}>
          {GENRES.map((g) => <option key={g} value={g}>{g}</option>)}
        </Filter>

        <Filter label="Year" value={year} onChange={(v) => setParam("year", v)}>
          {YEARS.map((y) => <option key={y} value={y}>{y}</option>)}
          {DECADES.map((d) => <option key={d} value={d}>{d}</option>)}
        </Filter>

        <Filter label="Rating" value={rating} onChange={(v) => setParam("rating", v)} disabled={isList}>
          {RATINGS.map((stars) => <option key={stars} value={stars}>{ratingName(stars)}</option>)}
        </Filter>

        <Filter label="Type" value={type} onChange={(v) => setParam("type", v)} disabled={isList}>
          <option value="film">Films</option>
          <option value="series">Series</option>
        </Filter>

        {/* Picking a period sorts by most logged in that period */}
        <Filter label="Popular" value={period} onChange={(v) => setParams({ period: v, sort: "" })}>
          {Object.entries(PERIOD_NAMES).map(([value, name]) => (
            <option key={value} value={value}>{name}</option>
          ))}
        </Filter>

        <Filter label="Sort" value={isList ? "" : sort} onChange={pickSort}>
          <option value="popular">Most logged</option>
          <option value="rating">Highest rated</option>
          <option value="lowest">Lowest rated</option>
          <option value="newest">Newest</option>
          <option value="oldest">Oldest</option>
          <option value="title">Title A to Z</option>
        </Filter>

        {/* The same lists as the home page rows, straight from TMDB */}
        <Filter label="TMDB list" value={isList ? sort : ""} onChange={pickSort} width="w-52">
          <option value="popular-films">Popular films this week</option>
          <option value="popular-series">Popular series this week</option>
          <option value="top-films">Top rated films</option>
          <option value="top-series">Top rated series</option>
          <option value="hidden-gems">Hidden gems</option>
          <option value="pinoy">Pelikulang Pinoy</option>
        </Filter>
      </div>

      {isList && (
        <p className="mt-3 text-sm text-muted">
          This list comes straight from TMDB, so only Genre and Year apply to it.t from TMDB, so the other filters don't apply to it.
        </p>
      )}

      {active.length > 0 && (
        <div className="mt-4 flex flex-wrap items-center gap-2 border-b border-line pb-4">
          {active.map((chip) => (
            <span key={chip.key} className="flex items-center gap-1 rounded-full bg-navy px-3 py-1 text-xs">
              {chip.label}
              <button type="button" onClick={() => setParam(chip.key, "")} aria-label={`Remove ${chip.label}`}>
                <Icon name="x" size={12} />
              </button>
            </span>
          ))}
          <button type="button" onClick={() => setSearchParams({})} className="btn-text ml-2">
            Clear all
          </button>
        </div>
      )}

      {loading ? (
        <p className="mt-8 text-muted">Loading titles...</p>
      ) : result.titles.length === 0 ? (
        <p className="mt-8 text-sm text-muted">
          No titles match these filters. Remove a filter or try another search.
        </p>
      ) : (
        <>
          <div className="mt-8 grid grid-cols-3 gap-3 sm:grid-cols-4 sm:gap-6 lg:grid-cols-6">
            {result.titles.map((title) => (
              <PosterCard key={title.id} title={title} showRating />
            ))}
          </div>

          {result.pages > 1 && (
            <div className="mt-10 flex items-center justify-center gap-4 text-sm">
              <button
                type="button"
                disabled={page <= 1}
                onClick={() => setParam("page", page - 1)}
                className="text-muted hover:text-snow disabled:opacity-40"
              >
                Previous
              </button>

              {pageNumbers(page, result.pages).map((number, i) => number === "..." ? (
                <span key={`gap-${i}`} className="text-muted">...</span>
              ) : (
                <button
                  key={number}
                  type="button"
                  onClick={() => setParam("page", number)}
                  className={number === page ? "border-b-2 border-garnet" : "text-muted hover:text-snow"}
                >
                  {number}
                </button>
              ))}

              <button
                type="button"
                disabled={page >= result.pages}
                onClick={() => setParam("page", page + 1)}
                className="text-muted hover:text-snow disabled:opacity-40"
              >
                Next
              </button>
            </div>
          )}
        </>
      )}
    </div>
  );
}

