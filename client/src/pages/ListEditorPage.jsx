import { useEffect, useState } from "react";
import { useNavigate, useParams } from "react-router-dom";
import api, { errorMessage } from "../services/api";
import Icon from "../components/Icon";
import CollaboratorsPanel from "../components/CollaboratorsPanel";
import { useAuth } from "../context/AuthContext";

const NO_POSTER = "https://placehold.co/300x450/14122A/A9A4C9?text=No+poster";

// Used for both /lists/new (create) and /lists/:id/edit (edit)
export default function ListEditorPage() {
  const { id } = useParams();
  const isEditing = Boolean(id);
  const navigate = useNavigate();
  const { user } = useAuth();
  const isAdmin = Boolean(user) && user.role === "admin"; // making a PelikuLog list

  const [form, setForm] = useState({ name: "", description: "", is_public: true });
  const [added, setAdded] = useState([]);
  const [dragIndex, setDragIndex] = useState(null); // the poster being dragged
  const [search, setSearch] = useState("");
  const [results, setResults] = useState([]);
  const [searching, setSearching] = useState(false);
  const [error, setError] = useState("");
  const [saving, setSaving] = useState(false);
  const [isOwner, setIsOwner] = useState(true); // collaborators only change the titles

  // When editing, load the list into the form
  useEffect(() => {
    if (!isEditing) return;

    api.get(`/lists/${id}`)
      .then((response) => {
        const list = response.data;
        setForm({
          name: list.name,
          description: list.description || "",
          is_public: Boolean(list.is_public)
        });
        setAdded(list.items);
        setIsOwner(list.is_owner);
      })
      .catch((err) => setError(errorMessage(err, "Unable to load this list.")));
  }, [id, isEditing]);

  // Search titles to add, 0.3 seconds after you stop typing. Like Browse, 2 or more
  // letters also search TMDB and add titles we don't have yet. An empty box shows popular titles.
  useEffect(() => {
    const q = search.trim();

    if (q.length === 1) {
      return undefined;
    }

    const timer = setTimeout(() => {
      setSearching(true);
      api.get("/titles", { params: { q, limit: 8, page: 1 } })
        .then((response) => setResults(response.data.titles))
        .catch(console.error)
        .finally(() => setSearching(false));
    }, q ? 300 : 0);

    return () => clearTimeout(timer);
  }, [search]);

  function isAdded(titleId) {
    return added.some((title) => title.id === titleId);
  }

  function addTitle(title) {
    if (!isAdded(title.id)) {
      setAdded([...added, title]);
    }
  }

  function removeTitle(titleId) {
    setAdded(added.filter((title) => title.id !== titleId));
  }

  // Drops the dragged poster on a spot. Dropping on an empty spot moves it to the end.
  function dropOn(target) {
    if (dragIndex === null) return;

    const next = [...added];
    const [moved] = next.splice(dragIndex, 1);
    next.splice(Math.min(target, next.length), 0, moved);

    setAdded(next);
    setDragIndex(null);
  }

  async function handleSave(event) {
    event.preventDefault();

    const data = { ...form, title_ids: added.map((title) => title.id) };

    try {
      setSaving(true);
      setError("");

      if (isEditing) {
        await api.put(`/lists/${id}`, data);
        navigate(isAdmin ? "/admin/lists" : `/lists/${id}`);
      } else {
        const response = await api.post("/lists", data);
        navigate(isAdmin ? "/admin/lists" : `/lists/${response.data.id}`);
      }
    } catch (err) {
      setError(errorMessage(err, "Unable to save this list."));
    } finally {
      setSaving(false);
    }
  }

  // Full rows of 6: at least 2 rows, and always one empty spot to drop on
  const slotCount = Math.max(12, Math.ceil((added.length + 1) / 6) * 6);

  return (
    <div className="page">
      <h1 className="heading">
        {!isEditing ? "Create list" : isOwner ? "Edit list" : `Add titles to ${form.name}`}
      </h1>
      {!isOwner && (
        <p className="mt-1 text-sm text-muted">You're a collaborator: you can add, remove and move titles.</p>
      )}

      <form onSubmit={handleSave}>
        <div className="mt-8 grid grid-cols-1 gap-8 lg:grid-cols-2 lg:gap-10">
          {/* LEFT: name, description and visibility */}
          <div className="space-y-5">
            <div>
              <label className="label" htmlFor="name">List name</label>
              <input
                id="name"
                value={form.name}
                onChange={(e) => setForm({ ...form, name: e.target.value })}
                placeholder="Give your list a name"
                required
                disabled={!isOwner}
                className="input"
              />
            </div>

            <div>
              <label className="label" htmlFor="description">Description</label>
              <textarea
                id="description"
                rows="3"
                value={form.description}
                onChange={(e) => setForm({ ...form, description: e.target.value })}
                placeholder="What brings these titles together?"
                disabled={!isOwner}
                className="input"
              />
            </div>

            <div>
              <span className="label">Visibility</span>
              <div className="flex gap-5 text-sm">
                <label className="flex items-center gap-2">
                  <input
                    type="radio"
                    checked={form.is_public}
                    onChange={() => setForm({ ...form, is_public: true })}
                    disabled={!isOwner}
                    className="accent-garnet"
                  />
                  Public
                </label>
                <label className="flex items-center gap-2">
                  <input
                    type="radio"
                    checked={!form.is_public}
                    onChange={() => setForm({ ...form, is_public: false })}
                    disabled={!isOwner}
                    className="accent-garnet"
                  />
                  Private
                </label>
              </div>
            </div>

            {isOwner && !isAdmin && <CollaboratorsPanel listId={id} />}
          </div>

          {/* RIGHT: find titles to add */}
          <section>
            <span className="label">Find titles</span>
            <div className="relative">
              <Icon name="search" className="absolute left-3 top-1/2 -translate-y-1/2 text-muted" />
              <input
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                onKeyDown={(e) => e.key === "Enter" && e.preventDefault()}
                placeholder="Search a film or series"
                className="input pl-9"
              />
            </div>
            <p className="mt-1 text-xs text-muted">
              {searching ? "Searching..." : "Titles not on PelikuLog yet are added from TMDB as you search."}
            </p>

            <ul className="mt-2 max-h-80 overflow-y-auto pr-4">
              {results.map((title) => (
                <li key={title.id} className="flex items-center gap-3 border-b border-line py-2">
                  <img src={title.poster_url || NO_POSTER} alt="" className="h-10 w-7 rounded object-cover" />
                  <div className="flex-1 text-sm">
                    <p className="font-semibold">{title.title}</p>
                    <p className="text-xs text-muted">{title.year}</p>
                  </div>
                  {isAdded(title.id) ? (
                    <span className="text-xs text-muted">Added</span>
                  ) : (
                    <button type="button" onClick={() => addTitle(title)} className="btn-text">Add</button>
                  )}
                </li>
              ))}
            </ul>
          </section>
        </div>

        {/* ADDED TITLES: drag a poster onto another spot to move it */}
        <section className="mt-10">
          <div className="flex items-baseline justify-between">
            <h2 className="section-title">
              Added titles <span className="ml-1 text-base font-normal text-muted">{added.length}</span>
            </h2>
            <p className="text-xs text-muted">
              {added.length > 1 ? "Drag a poster to move it." : "Search for a title to add it to your list."}
            </p>
          </div>

          <div className="mt-4 grid grid-cols-3 gap-3 sm:grid-cols-4 sm:gap-4 md:grid-cols-6">
            {Array.from({ length: slotCount }, (_, index) => {
              const title = added[index];

              if (!title) {
                return (
                  <div
                    key={`empty-${index}`}
                    onDragOver={(e) => e.preventDefault()}
                    onDrop={() => dropOn(index)}
                    className="aspect-[2/3] rounded border-2 border-dashed border-line"
                  />
                );
              }

              return (
                <div
                  key={title.id}
                  draggable
                  onDragStart={(e) => {
                    e.dataTransfer.setData("text/plain", String(index));
                    setDragIndex(index);
                  }}
                  onDragEnd={() => setDragIndex(null)}
                  onDragOver={(e) => e.preventDefault()}
                  onDrop={() => dropOn(index)}
                  title={title.year ? `${title.title} (${title.year})` : title.title}
                  className={`group relative cursor-grab active:cursor-grabbing ${dragIndex === index ? "opacity-40" : ""}`}
                >
                  <img
                    src={title.poster_url || NO_POSTER}
                    alt={title.title}
                    draggable={false}
                    className="aspect-[2/3] w-full rounded object-cover ring-1 ring-white/5"
                  />
                  <span className="absolute left-1.5 top-1.5 rounded bg-black/75 px-1.5 text-xs font-semibold">
                    {index + 1}
                  </span>
                  <button
                    type="button"
                    onClick={() => removeTitle(title.id)}
                    aria-label={`Remove ${title.title}`}
                    className="absolute right-1.5 top-1.5 hidden rounded-full bg-black/80 p-1 text-snow hover:text-danger group-hover:block"
                  >
                    <Icon name="x" size={14} />
                  </button>
                </div>
              );
            })}
          </div>
        </section>

        {error && <p className="mt-6 text-sm text-danger">{error}</p>}

        <div className="mt-8 flex items-center gap-4">
          <button type="submit" disabled={saving} className="btn-primary">
            {saving ? "Saving..." : isEditing ? "Save list" : "Create list"}
          </button>
          <button type="button" onClick={() => navigate(-1)} className="btn-text">Cancel</button>
        </div>
      </form>
    </div>
  );
}
