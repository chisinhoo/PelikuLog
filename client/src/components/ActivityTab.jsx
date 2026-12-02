import { useEffect, useState } from "react";
import api from "../services/api";
import ActivityList from "./ActivityList";

// The Activity tab of a profile: what the person did lately
export default function ActivityTab({ username }) {
  const [items, setItems] = useState(null);

  useEffect(() => {
    api.get(`/users/${username}/activity`)
      .then((response) => setItems(response.data))
      .catch(console.error);
  }, [username]);

  if (!items) return <p className="text-sm text-muted">Loading...</p>;

  return <ActivityList items={items} empty="Nothing here yet." />;
}
