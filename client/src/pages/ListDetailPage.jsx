import { useEffect, useState } from "react";
import { Link, useNavigate, useParams } from "react-router-dom";
import api, { errorMessage } from "../services/api";
import { useAuth } from "../context/AuthContext";
import Avatar from "../components/Avatar";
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
  const owner = list.display_name || list.username;

  return (
    <div className="page">
      {/* HEADER: the name and description over a soft blur of the first posters */}
      <header className="relative overflow-hidden rounded-2xl border border-line bg-surface">
        {list.items.length > 0 && (
          <div className="absolute inset-0 grid scale-110 grid-cols-6 opacity-30 blur-2xl" aria-hidden="true">
            {list.items.slice(0, 6).map((title) => (
              <img key={title.id} src={title.poster_url} alt="" className="h-full w-full object-cover" />
            ))}
          </div>
        )}
        <div className="absolute inset-0 bg-gradient-to-r from-surface via-surface/85 to-surface/40" />

        <div className="relative p-10">
          <p className="text-xs font-semibold uppercase tracking-[0.2em] text-gold">
            List{!list.is_public && " · Private"}
          </p>
          <h1 className="mt-3 max-w-3xl font-display text-5xl font-semibold leading-tight">{list.name}</h1>

          {list.description && (
            <p className="mt-5 max-w-2xl whitespace-pre-line border-l-2 border-garnet pl-4 text-lg leading-8 text-snow/90">
              {list.description}
            </p>
          )}

          <div className="mt-8 flex items-center justify-between gap-6">
            <div className="flex items-center gap-3 text-sm">
              <Avatar name={owner} src={list.avatar_url} size="h-9 w-9 text-sm" />
              <p>
                <span className="text-muted">List by </span>
                <Link to={`/u/${list.username}`} className="font-semibold hover:underline">{owner}</Link>
              </p>
              <span className="text-muted">·</span>
              <p className="text-muted">
                {list.items.length} {list.items.length === 1 ? "title" : "titles"}
              </p>
            </div>

            <div className="flex items-center gap-4">
              {isOwner && (
                <>
                  <Link to={`/lists/${list.id}/edit`} className="btn-secondary">Edit list</Link>
                  <button type="button" onClick={() => setConfirmingDelete(true)} className="btn-text text-danger">
                    Delete list
                  </button>
                </>
              )}
            </div>
          </div>
        </div>
      </header>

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
        <div className="mt-8 grid grid-cols-6 gap-4">
          {list.items.map((title) => (
            <Link
              key={title.id}
              to={`/titles/${title.id}`}
              title={title.year ? `${title.title} (${title.year})` : title.title}
              className="group block"
            >
              <img
                src={title.poster_url || "https://placehold.co/300x450/14122A/A9A4C9?text=No+poster"}
                alt={title.title}
                className="aspect-[2/3] w-full rounded object-cover ring-1 ring-white/5 transition-transform duration-150 group-hover:-translate-y-1"
              />
            </Link>
          ))}
        </div>
      )}
    </div>
  );
}
