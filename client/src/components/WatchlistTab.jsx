import { useEffect, useState } from "react";
import api from "../services/api";
import TitleGrid from "./TitleGrid";

// The Watchlist tab of a profile: titles the person wants to watch, 8 posters per row
export default function WatchlistTab({ username }) {
  const [entries, setEntries] = useState(null);

  useEffect(() => {
    api.get(`/users/${username}/diary`)
      .then((response) => setEntries(response.data.filter((entry) => entry.status === "plan")))
      .catch(console.error);
  }, [username]);

  if (!entries) return <p className="text-sm text-muted">Loading...</p>;

  // TitleGrid links each poster with "id", so use the title's id
  const items = entries.map((entry) => ({ ...entry, id: entry.title_id, rating: null }));

  return <TitleGrid items={items} empty="The watchlist is empty." />;
}
