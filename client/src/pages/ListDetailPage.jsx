import { useEffect, useState } from "react";
import { Link, useNavigate, useParams } from "react-router-dom";
import api, { errorMessage } from "../services/api";
import { useAuth } from "../context/AuthContext";
import Avatar from "../components/Avatar";
import ConfirmModal from "../components/ConfirmModal";
import Icon from "../components/Icon";
import Toast from "../components/Toast";
import ListComments from "../components/ListComments";
import LoadMore from "../components/LoadMore";
import { GENRES } from "../utils/format";

// How to sort a list's titles (the list's own order is the default)
const SORTS = [
  { value: "list", label: "List order" },
  { value: "newest", label: "Newest first" },
  { value: "oldest", label: "Oldest first" },
  { value: "title", label: "Title A to Z" }
];

function compare(sort, a, b) {
  if (sort === "newest") return (b.year || 0) - (a.year || 0);
  if (sort === "oldest") return (a.year || 9999) - (b.year || 9999);
  if (sort === "title") return a.title.localeCompare(b.title);
  return 0; // list order: keep the order the titles came in
}

export default function ListDetailPage() {
  const { id } = useParams();
  const { user } = useAuth();
  const navigate = useNavigate();

  const [list, setList] = useState(null);
  const [error, setError] = useState("");
  const [confirmingDelete, setConfirmingDelete] = useState(false);
  const [sort, setSort] = useState("list");
  const [genre, setGenre] = useState("");
  const [decade, setDecade] = useState(""); // e.g. "1990"
  const [limit, setLimit] = useState(36); // 6 rows of 6 posters

  // A new sort or filter starts again from the first 6 rows
  useEffect(() => {
    setLimit(36);
  }, [sort, genre, decade]);
  const [toast, setToast] = useState(null);

  useEffect(() => {
    api.get(`/lists/${id}`)
      .then((response) => setList(response.data))
      .catch((err) => setError(errorMessage(err, "Unable to load this list.")));
  }, [id, user]);

  // Likes the list, or unlikes it (guests are sent to log in)
  async function toggleLike() {
    if (!user) {
      navigate("/login");
      return;
    }

    try {
      const response = await api.post(`/lists/${id}/like`);
      setList({ ...list, ...response.data });
    } catch (err) {
      setToast({ text: errorMessage(err, "Unable to like this list."), error: true });
    }
  }

  // Saves the list, or unsaves it (guests are sent to log in)
  async function toggleSave() {
    if (!user) {
      navigate("/login");
      return;
    }

    try {
      const response = await api.post(`/lists/${id}/save`);
      setList({ ...list, saved: response.data.saved });
      setToast({ text: response.data.saved ? "List saved. Find it under Lists on your profile." : "List unsaved." });
    } catch (err) {
      setToast({ text: errorMessage(err, "Unable to save this list."), error: true });
    }
  }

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
  const byPelikuLog = list.owner_role === "admin";
  const owner = byPelikuLog ? "PelikuLog" : list.display_name || list.username;
  const joined = (list.collaborators || []).filter((person) => person.status === "accepted");

  // The decades this list has titles from, newest first
  const decades = [...new Set(list.items.filter((t) => t.year).map((t) => Math.floor(t.year / 10) * 10))]
    .sort((a, b) => b - a);

  const shown = list.items
    .filter((title) => !genre || (title.genres || "").includes(genre))
    .filter((title) => !decade || Math.floor(title.year / 10) * 10 === Number(decade))
    .sort((a, b) => compare(sort, a, b));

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

        <div className="relative p-5 sm:p-10">
          <p className="text-xs font-semibold uppercase tracking-[0.2em] text-gold">
            List{!list.is_public && " · Private"}
          </p>
          <h1 className="mt-3 max-w-3xl font-display text-3xl font-semibold leading-tight sm:text-5xl">{list.name}</h1>

          {list.description && (
            <p className="mt-5 max-w-2xl whitespace-pre-line border-l-2 border-garnet pl-4 text-lg leading-8 text-snow/90">
              {list.description}
            </p>
          )}

          <div className="mt-8 flex flex-wrap items-center justify-between gap-4 sm:gap-6">
            <div className="flex items-center gap-3 text-sm">
              <Avatar name={owner} src={list.avatar_url} size="h-9 w-9 text-sm" />
              <p>
                <span className="text-muted">List by </span>
                {byPelikuLog ? (
                  <span className="font-semibold">PelikuLog</span>
                ) : (
                  <Link to={`/u/${list.username}`} className="font-semibold hover:underline">{owner}</Link>
                )}
                {joined.length > 0 && (
                  <span className="text-muted">
                    {" "}with {joined.map((person) => person.display_name || person.username).join(", ")}
                  </span>
                )}
              </p>
              <span className="text-muted">·</span>
              <p className="text-muted">
                {list.items.length} {list.items.length === 1 ? "title" : "titles"}
              </p>
            </div>

            <div className="flex items-center gap-5">
              <button
                type="button"
                onClick={toggleLike}
                aria-label="Like this list"
                className={`flex items-center gap-1.5 text-sm ${
                  list.liked ? "text-garnet-hover" : "text-muted hover:text-snow"
                }`}
              >
                <Icon name="heart" size={20} filled={list.liked} />
                {list.like_count}
              </button>

              {!isOwner && (
                <button
                  type="button"
                  onClick={toggleSave}
                  className={`flex items-center gap-1.5 text-sm ${
                    list.saved ? "text-gold" : "text-muted hover:text-snow"
                  }`}
                >
                  <Icon name="bookmark" size={20} filled={list.saved} />
                  {list.saved ? "Saved" : "Save"}
                </button>
              )}

              {list.can_edit && (
                <Link to={`/lists/${list.id}/edit`} className="btn-secondary">
                  {isOwner ? "Edit list" : "Add titles"}
                </Link>
              )}

              {isOwner && (
                <button type="button" onClick={() => setConfirmingDelete(true)} className="btn-text text-danger">
                  Delete list
                </button>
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
        <>
          <div className="mt-8 flex flex-wrap items-center justify-between gap-4">
            <p className="text-sm text-muted">
              {shown.length === list.items.length
                ? `${list.items.length} titles`
                : `${shown.length} of ${list.items.length} titles`}
            </p>

            <div className="grid w-full grid-cols-3 gap-2 sm:flex sm:w-auto sm:gap-3">
              <select value={decade} onChange={(e) => setDecade(e.target.value)} aria-label="Year" className="input min-w-0 py-1.5 sm:w-36">
                <option value="">All years</option>
                {decades.map((value) => (
                  <option key={value} value={value}>{value}s</option>
                ))}
              </select>

              <select value={genre} onChange={(e) => setGenre(e.target.value)} aria-label="Genre" className="input min-w-0 py-1.5 sm:w-40">
                <option value="">All genres</option>
                {GENRES.map((name) => (
                  <option key={name} value={name}>{name}</option>
                ))}
              </select>

              <select value={sort} onChange={(e) => setSort(e.target.value)} aria-label="Sort" className="input min-w-0 py-1.5 sm:w-44">
                {SORTS.map((item) => (
                  <option key={item.value} value={item.value}>{item.label}</option>
                ))}
              </select>
            </div>
          </div>

          {shown.length === 0 && <p className="mt-6 text-sm text-muted">No titles match these filters.</p>}

          <div className="mt-6 grid grid-cols-3 gap-3 sm:grid-cols-4 sm:gap-4 md:grid-cols-6">
            {shown.slice(0, limit).map((title) => (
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

          {shown.length > limit && <LoadMore onClick={() => setLimit(limit + 36)} />}
        </>
      )}

      <ListComments listId={list.id} ownerId={list.user_id} />

      {toast && <Toast toast={toast} onClose={() => setToast(null)} />}
    </div>
  );
}
