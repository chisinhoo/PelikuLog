import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import api from "../services/api";
import { useAuth } from "../context/AuthContext";
import ListRow from "../components/ListRow";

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
      <div className="flex items-center justify-between border-b border-line pb-4">
        <h1 className="heading">Lists</h1>
        {user && <Link to="/lists/new" className="btn-primary">Create list</Link>}
      </div>

      {loading ? (
        <p className="mt-6 text-muted">Loading lists...</p>
      ) : lists.length === 0 ? (
        <p className="mt-6 text-sm text-muted">No lists yet. Make the first one.</p>
      ) : (
        lists.map((list) => <ListRow key={list.id} list={list} />)
      )}
    </div>
  );
}
