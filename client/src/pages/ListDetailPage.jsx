import { useEffect, useState } from "react";
import { Link, useNavigate, useParams } from "react-router-dom";
import api, { errorMessage } from "../services/api";
import { useAuth } from "../context/AuthContext";
import PosterCard from "../components/PosterCard";
import ConfirmModal from "../components/ConfirmModal";

export default function ListDetailPage() {
  const { id } = useParams();
  const { user } = useAuth();
  const navigate = useNavigate();

  const [list, setList] = useState(null);
  const [error, setError] = useState("");
  const [confirmingDelete, setConfirmingDelete] = useState(false);

  useEffect(() => {
    api.get(`/lists/${id}`)
      .then((response) => setList(response.data))
      .catch((err) => setError(errorMessage(err, "Unable to load this list.")));
  }, [id, user]);

  // Runs after "Delete list" is clicked in the pop-up
  async function handleDelete() {
    try {
      await api.delete(`/lists/${id}`);
      navigate("/lists");
    } catch (err) {
      setError(errorMessage(err, "Unable to delete this list."));
    }
  }

  if (error) return <p className="page text-danger">{error}</p>;
  if (!list) return <p className="page text-muted">Loading...</p>;

  const isOwner = user && user.id === list.user_id;

  return (
    <div className="page">
      <div className="flex items-start justify-between">
        <div>
          <h1 className="heading">{list.name}</h1>
          {list.description && <p className="mt-2">{list.description}</p>}
          <p className="mt-2 text-xs text-muted">
            By {list.username}, {list.items.length} titles
            {!list.is_public && " (private)"}
          </p>
        </div>

        {isOwner && (
          <div className="flex gap-3">
            <Link to={`/lists/${list.id}/edit`} className="btn-secondary">Edit list</Link>
            <button type="button" onClick={() => setConfirmingDelete(true)} className="btn-text text-danger">
              Delete list
            </button>
          </div>
        )}
      </div>

      {confirmingDelete && (
        <ConfirmModal
          title={`Delete ${list.name}?`}
          message="The list and its titles will be deleted. This cannot be undone."
          confirmText="Delete list"
          onConfirm={handleDelete}
          onClose={() => setConfirmingDelete(false)}
        />
      )}

      {list.items.length === 0 ? (
        <p className="mt-8 text-sm text-muted">This list is empty.</p>
      ) : (
        <div className="mt-8 grid grid-cols-6 gap-6">
          {list.items.map((title) => (
            <PosterCard key={title.id} title={title} />
          ))}
        </div>
      )}
    </div>
  );
}
