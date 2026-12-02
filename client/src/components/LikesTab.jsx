import { useEffect, useState } from "react";
import api from "../services/api";
import TitleGrid from "./TitleGrid";
import Tabs from "./Tabs";
import ProfileFilters from "./ProfileFilters";

const SORTS = [
  { value: "liked", label: "Recently liked" },
  { value: "rating", label: "Your rating" },
  { value: "newest", label: "Newest" },
  { value: "oldest", label: "Oldest" },
  { value: "title", label: "Title A to Z" }
];

// How to compare two liked titles for each sort
function compare(sort, a, b) {
  if (sort === "rating") return (Number(b.rating) || 0) - (Number(a.rating) || 0);
  if (sort === "newest") return (b.year || 0) - (a.year || 0);
  if (sort === "oldest") return (a.year || 9999) - (b.year || 9999);
  if (sort === "title") return a.title.localeCompare(b.title);
  return String(b.liked_at).localeCompare(String(a.liked_at));
}

// The Likes tab of a profile: liked films and series, 8 posters per row,
// each with the person's stars and a heart
export default function LikesTab({ username }) {
  const [titles, setTitles] = useState(null);
  const [type, setType] = useState("film"); // "film" or "series"
  const [sort, setSort] = useState("liked");
  const [genre, setGenre] = useState("");
  const [rating, setRating] = useState(0); // 0 means every rating

  useEffect(() => {
    api.get(`/users/${username}/likes`)
      .then((response) => setTitles(response.data))
      .catch(console.error);
  }, [username]);

  if (!titles) return <p className="text-sm text-muted">Loading...</p>;

  const shown = titles
    .filter((title) => title.type === type)
    .filter((title) => !genre || (title.genres || "").includes(genre))
    .filter((title) => !rating || Number(title.rating) === rating)
    .sort((a, b) => compare(sort, a, b));

  return (
    <div>
      <ProfileFilters
        sorts={SORTS}
        sort={sort}
        onSort={setSort}
        genre={genre}
        onGenre={setGenre}
        rating={rating}
        onRating={setRating}
      >
        <Tabs
          value={type}
          onChange={setType}
          tabs={[
            { value: "film", label: "Films", count: titles.filter((t) => t.type === "film").length },
            { value: "series", label: "Series", count: titles.filter((t) => t.type === "series").length }
          ]}
        />
      </ProfileFilters>

      <TitleGrid
        key={`${type}-${sort}-${genre}-${rating}`}
        items={shown}
        pageSize={40}
        empty={`No liked ${type === "film" ? "films" : "series"} yet.`}
      />
    </div>
  );
}
