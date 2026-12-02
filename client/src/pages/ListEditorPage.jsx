import { useEffect, useState } from "react";
import { useNavigate, useParams } from "react-router-dom";
import api, { errorMessage } from "../services/api";
import Icon from "../components/Icon";

// Used for both /lists/new (create) and /lists/:id/edit (edit)
export default function ListEditorPage() {
  const { id } = useParams();
  const isEditing = Boolean(id);
  const navigate = useNavigate();

  const [form, setForm] = useState({ name: "", description: "", is_public: true });
  const [added, setAdded] = useState([]);
  const [search, setSearch] = useState("");
  const [results, setResults] = useState([]);
  const [searching, setSearching] = useState(false);
  const [error, setError] = useState("");
  const [saving, setSaving] = useState(false);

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

  // Moves a title up (-1) or down (+1) in the list
  function moveTitle(index, direction) {
    const next = [...added];
    const target = index + direction;

    if (target < 0 || target >= next.length) return;

    [next[index], next[target]] = [next[target], next[index]];
    setAdded(next);
  }

  async function handleSave(event) {
    event.preventDefault();

    const data = { ...form, title_ids: added.map((title) => title.id) };

    try {
      setSaving(true);
      setError("");

      if (isEditing) {
        await api.put(`/lists/${id}`, data);
        navigate(`/lists/${id}`);
      } else {
        const response = await api.post("/lists", data);
        navigate(`/lists/${response.data.id}`);
      }
    } catch (err) {
      setError(errorMessage(err, "Unable to save this list."));
    } finally {
      setSaving(false);
    }
  }

  return (
    <div className="page">
      <h1 className="heading">{isEditing ? "Edit list" : "Create list"}</h1>

      <div className="mt-8 grid grid-cols-2 gap-10">
        {/* LEFT: the list form */}
        <form onSubmit={handleSave} className="space-y-5">
          <div>
            <label className="label" htmlFor="name">List name</label>
            <input
              id="name"
              value={form.name}
              onChange={(e) => setForm({ ...form, name: e.target.value })}
              placeholder="Give your list a name"
              required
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
                  className="accent-garnet"
                />
                Public
              </label>
              <label className="flex items-center gap-2">
                <input
                  type="radio"
                  checked={!form.is_public}
                  onChange={() => setForm({ ...form, is_public: false })}
                  className="accent-garnet"
                />
                Private
              </label>
            </div>
          </div>

          <div>
            <h2 className="font-semibold">Added titles</h2>
            {added.length === 0 ? (
              <p className="mt-1 text-xs text-muted">Search for a title to add it to your list.</p>
            ) : (
              <ul className="mt-2">
                {added.map((title, index) => (
                  <li key={title.id} className="flex items-center gap-3 border-b border-line py-2">
                    <div className="flex flex-col text-muted">
                      <button type="button" onClick={() => moveTitle(index, -1)} aria-label="Move up" className="hover:text-snow">
                        <Icon name="up" size={14} />
                      </button>
                      <button type="button" onClick={() => moveTitle(index, 1)} aria-label="Move down" className="hover:text-snow">
                        <Icon name="down" size={14} />
                      </button>
                    </div>
                    <img src={title.poster_url} alt="" className="h-10 w-7 rounded object-cover" />
                    <div className="flex-1 text-sm">
                      <p className="font-semibold">{title.title}</p>
                      <p className="text-xs text-muted">{title.year}</p>
                    </div>
                    <button type="button" onClick={() => removeTitle(title.id)} aria-label="Remove" className="text-muted hover:text-danger">
                      <Icon name="x" />
                    </button>
                  </li>
                ))}
              </ul>
            )}
          </div>

          {error && <p className="text-sm text-danger">{error}</p>}

          <div className="flex items-center gap-4">
            <button type="submit" disabled={saving} className="btn-primary">
              {saving ? "Saving..." : isEditing ? "Save list" : "Create list"}
            </button>
            <button type="button" onClick={() => navigate(-1)} className="btn-text">Cancel</button>
          </div>
        </form>

        {/* RIGHT: find titles to add */}
        <section>
          <span className="label">Find titles</span>
          <div className="relative">
            <Icon name="search" className="absolute left-3 top-1/2 -translate-y-1/2 text-muted" />
            <input
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search a film or series"
              className="input pl-9"
            />
          </div>
          <p className="mt-1 text-xs text-muted">
            {searching ? "Searching..." : "Titles not on PelikuLog yet are added from TMDB as you search."}
          </p>

          <ul className="mt-2">
            {results.map((title) => (
              <li key={title.id} className="flex items-center gap-3 border-b border-line py-2">
                <img src={title.poster_url} alt="" className="h-10 w-7 rounded object-cover" />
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
    </div>
  );
}
