import { useEffect, useState } from "react";
import api from "../services/api";
import TitleGrid from "./TitleGrid";
import Tabs from "./Tabs";

// The Likes tab of a profile: liked films and series, 8 posters per row,
// each with the person's stars and a heart
export default function LikesTab({ username }) {
  const [titles, setTitles] = useState(null);
  const [type, setType] = useState("film"); // "film" or "series"

  useEffect(() => {
    api.get(`/users/${username}/likes`)
      .then((response) => setTitles(response.data))
      .catch(console.error);
  }, [username]);

  if (!titles) return <p className="text-sm text-muted">Loading...</p>;

  const shown = titles.filter((title) => title.type === type);

  return (
    <div>
      <div className="mb-6">
        <Tabs
          value={type}
          onChange={setType}
          tabs={[
            { value: "film", label: "Films", count: titles.filter((t) => t.type === "film").length },
            { value: "series", label: "Series", count: titles.filter((t) => t.type === "series").length }
          ]}
        />
      </div>

      <TitleGrid items={shown} empty={`No liked ${type === "film" ? "films" : "series"} yet.`} />
    </div>
  );
}
