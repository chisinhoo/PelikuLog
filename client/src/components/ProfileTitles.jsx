import { useEffect, useState } from "react";
import api from "../services/api";
import TitleGrid from "./TitleGrid";

// The Films or Series tab of a profile: everything the person watched or reviewed.
// type is "film" or "series".
export default function ProfileTitles({ username, type }) {
  const [titles, setTitles] = useState(null);

  useEffect(() => {
    setTitles(null);
    api.get(`/users/${username}/titles`, { params: { type } })
      .then((response) => setTitles(response.data))
      .catch(console.error);
  }, [username, type]);

  if (!titles) return <p className="text-sm text-muted">Loading...</p>;

  return (
    <TitleGrid
      items={titles}
      empty={type === "film" ? "No films watched yet." : "No series watched yet."}
    />
  );
}
