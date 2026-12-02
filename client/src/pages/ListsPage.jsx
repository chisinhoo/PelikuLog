import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import api from "../services/api";
import { useAuth } from "../context/AuthContext";
import ListCard from "../components/ListCard";

// Every member's public lists (and your private ones), 2 per row
export default function ListsPage() {
  const { user } = useAuth();
  const [lists, setLists] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    api.get("/lists")
      .then((response) => setLists(response.data))
      .catch(console.error)
      .finally(() => setLoading(false));
  }, [user]);

  return (
    <div className="page">
      <div className="flex items-end justify-between border-b border-line pb-4">
        <div>
          <h1 className="heading">Lists</h1>
          <p className="mt-1 text-sm text-muted">Collections made by PelikuLog members.</p>
        </div>
        {user && <Link to="/lists/new" className="btn-primary">Create list</Link>}
      </div>

      {loading ? (
        <p className="mt-6 text-muted">Loading lists...</p>
      ) : lists.length === 0 ? (
        <p className="mt-6 text-sm text-muted">No lists yet. Make the first one.</p>
      ) : (
        <div className="mt-8 grid grid-cols-2 gap-6">
          {lists.map((list) => <ListCard key={list.id} list={list} />)}
        </div>
      )}
    </div>
  );
}
