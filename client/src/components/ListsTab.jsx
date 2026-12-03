import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import api from "../services/api";
import Tabs from "./Tabs";
import ListCard from "./ListCard";

// The Lists tab of a profile: lists the person made, lists shared with them
// (they collaborate on them) and lists they saved
export default function ListsTab({ username, isMe }) {
  const [view, setView] = useState("user"); // "user", "shared" or "saved"
  const [lists, setLists] = useState(null);

  useEffect(() => {
    setLists(null);

    Promise.all(
      ["user", "shared", "saved"].map((key) => api.get("/lists", { params: { [key]: username } }))
    )
      .then(([own, shared, saved]) => setLists({ user: own.data, shared: shared.data, saved: saved.data }))
      .catch(console.error);
  }, [username]);

  if (!lists) return <p className="text-sm text-muted">Loading...</p>;

  const empty = {
    user: "No lists yet.",
    shared: isMe ? "Lists friends invite you to will show here." : "No shared lists.",
    saved: isMe ? "Save a list with its bookmark to find it here." : "No saved lists."
  };

  return (
    <div>
      <div className="mb-6 flex flex-col-reverse gap-4 sm:flex-row sm:items-end sm:justify-between">
        <Tabs
          value={view}
          onChange={setView}
          tabs={[
            { value: "user", label: isMe ? "Your lists" : "Lists", count: lists.user.length },
            { value: "shared", label: isMe ? "Shared with you" : "Shared", count: lists.shared.length },
            { value: "saved", label: "Saved", count: lists.saved.length }
          ]}
        />
        {isMe && <Link to="/lists/new" className="btn-primary self-end sm:self-auto">Create list</Link>}
      </div>

      {lists[view].length === 0 ? (
        <p className="text-sm text-muted">{empty[view]}</p>
      ) : (
        <div className="grid grid-cols-1 gap-6 md:grid-cols-2">
          {lists[view].map((list) => <ListCard key={list.id} list={list} />)}
        </div>
      )}
    </div>
  );
}
