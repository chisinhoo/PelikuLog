import { useEffect, useState } from "react";
import api from "../services/api";
import TitleGrid from "./TitleGrid";
import Tabs from "./Tabs";

// The Watchlist tab of a profile: titles the person wants to watch, 8 posters per row,
// with Films and Series tabs
export default function WatchlistTab({ username }) {
  const [entries, setEntries] = useState(null);
  const [type, setType] = useState("film"); // "film" or "series"

  useEffect(() => {
    api.get(`/users/${username}/diary`)
      .then((response) => setEntries(response.data.filter((entry) => entry.status === "plan")))
      .catch(console.error);
  }, [username]);

  if (!entries) return <p className="text-sm text-muted">Loading...</p>;

  // TitleGrid links each poster with "id", so use the title's id
  const items = entries
    .filter((entry) => entry.type === type)
    .map((entry) => ({ ...entry, id: entry.title_id, rating: null }));

  return (
    <div>
      <div className="mb-6">
        <Tabs
          value={type}
          onChange={setType}
          tabs={[
            { value: "film", label: "Films", count: entries.filter((e) => e.type === "film").length },
            { value: "series", label: "Series", count: entries.filter((e) => e.type === "series").length }
          ]}
        />
      </div>

      <TitleGrid items={items} empty={`No ${type === "film" ? "films" : "series"} on the watchlist.`} />
    </div>
  );
}
