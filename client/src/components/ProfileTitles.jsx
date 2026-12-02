import { useEffect, useState } from "react";
import api from "../services/api";
import TitleGrid from "./TitleGrid";
import ProfileFilters from "./ProfileFilters";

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

  useEffect(() => {
    api.get(`/users/${username}/titles`, { params: { type, sort, genre } })
      .then((response) => setTitles(response.data))
      .catch(console.error);
  }, [username, type, sort, genre]);

  const word = type === "film" ? "films" : "series";

  return (
    <div>
      <ProfileFilters sorts={SORTS} sort={sort} onSort={setSort} genre={genre} onGenre={setGenre} />

      {!titles ? (
        <p className="text-sm text-muted">Loading...</p>
      ) : (
        <TitleGrid
          items={titles}
          empty={genre ? `No ${genre} ${word} here.` : `No ${word} watched yet.`}
        />
      )}
    </div>
  );
}
