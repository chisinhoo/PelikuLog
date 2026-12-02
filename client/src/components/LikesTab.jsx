import { useEffect, useState } from "react";
import api from "../services/api";
import TitleGrid from "./TitleGrid";

// The Likes tab of a profile: liked films and series, 8 posters per row,
// each with the person's stars and a heart
export default function LikesTab({ username }) {
  const [titles, setTitles] = useState(null);

  useEffect(() => {
    api.get(`/users/${username}/likes`)
      .then((response) => setTitles(response.data))
      .catch(console.error);
  }, [username]);

  if (!titles) return <p className="text-sm text-muted">Loading...</p>;

  return <TitleGrid items={titles} empty="No likes yet." />;
}
