import { useEffect, useState } from "react";
import api from "../services/api";
import TitleGrid from "./TitleGrid";
import ProfileFilters from "./ProfileFilters";
import { useOnChange } from "../utils/events";

const SORTS = [
  { value: "recent", label: "Recently logged" },
  { value: "rating", label: "Your rating" },
  { value: "newest", label: "Newest" },
  { value: "oldest", label: "Oldest" },
  { value: "title", label: "Title A to Z" }
];

// The Films or Series tab of a profile: everything the person watched or reviewed.
// type is "film" or "series".
export default function ProfileTitles({ username, type }) {
  const [titles, setTitles] = useState(null);
  const [sort, setSort] = useState("recent");
  const [genre, setGenre] = useState("");
  const [rating, setRating] = useState(0); // 0 means every rating
  const [version, setVersion] = useState(0); // goes up when a log changes, to load again

  useOnChange(() => setVersion((current) => current + 1));

  useEffect(() => {
    api.get(`/users/${username}/titles`, { params: { type, sort, genre } })
      .then((response) => setTitles(response.data))
      .catch(console.error);
  }, [username, type, sort, genre, version]);

  const word = type === "film" ? "films" : "series";
  const shown = titles ? titles.filter((title) => !rating || Number(title.rating) === rating) : null;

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
      />

      {!shown ? (
        <p className="text-sm text-muted">Loading...</p>
      ) : (
        <TitleGrid
          key={`${type}-${sort}-${genre}-${rating}`}
          items={shown}
          pageSize={40}
          empty={genre || rating ? `No ${word} match these filters.` : `No ${word} watched yet.`}
        />
      )}
    </div>
  );
}
