import { useEffect, useState } from "react";
import api from "../services/api";
import TitleGrid from "./TitleGrid";
import Tabs from "./Tabs";
import ProfileFilters from "./ProfileFilters";
import { useOnChange } from "../utils/events";

const SORTS = [
  { value: "added", label: "Recently added" },
  { value: "first", label: "First added" },
  { value: "newest", label: "Newest" },
  { value: "oldest", label: "Oldest" },
  { value: "title", label: "Title A to Z" }
];

// How to compare two watchlist entries for each sort
function compare(sort, a, b) {
  if (sort === "first") return String(a.created_at).localeCompare(String(b.created_at));
  if (sort === "newest") return (b.year || 0) - (a.year || 0);
  if (sort === "oldest") return (a.year || 9999) - (b.year || 9999);
  if (sort === "title") return a.title.localeCompare(b.title);
  return String(b.created_at).localeCompare(String(a.created_at));
}

// The Watchlist tab of a profile: titles the person wants to watch, 8 posters per row,
// with Films and Series tabs
export default function WatchlistTab({ username }) {
  const [entries, setEntries] = useState(null);
  const [type, setType] = useState("all"); // "all", "film" or "series"
  const [sort, setSort] = useState("added");
  const [genre, setGenre] = useState("");
  const [version, setVersion] = useState(0); // goes up when a log changes, to load again

  useOnChange(() => setVersion((current) => current + 1));

  useEffect(() => {
    api.get(`/users/${username}/diary`)
      .then((response) => setEntries(response.data.filter((entry) => entry.status === "plan")))
      .catch(console.error);
  }, [username, version]);

  if (!entries) return <p className="text-sm text-muted">Loading...</p>;

  // TitleGrid links each poster with "id", so use the title's id
  const items = entries
    .filter((entry) => type === "all" || entry.type === type)
    .filter((entry) => !genre || (entry.genres || "").includes(genre))
    .sort((a, b) => compare(sort, a, b))
    .map((entry) => ({ ...entry, id: entry.title_id, rating: null }));

  return (
    <div>
      <ProfileFilters sorts={SORTS} sort={sort} onSort={setSort} genre={genre} onGenre={setGenre}>
        <Tabs
          value={type}
          onChange={setType}
          tabs={[
            { value: "all", label: "All", count: entries.length },
            { value: "film", label: "Films", count: entries.filter((e) => e.type === "film").length },
            { value: "series", label: "Series", count: entries.filter((e) => e.type === "series").length }
          ]}
        />
      </ProfileFilters>

      <TitleGrid
        key={`${type}-${sort}-${genre}`}
        items={items}
        pageSize={40}
        empty={`No ${{ all: "titles", film: "films", series: "series" }[type]} on the watchlist.`}
      />
    </div>
  );
}
