import { useEffect, useState } from "react";
import api, { errorMessage } from "../../services/api";
import Icon from "../../components/Icon";

const EMPTY_FORM = {
  title: "",
  type: "film",
  year: "",
  genres: "",
  runtime: "",
  poster_url: "",
  overview: ""
};

export default function AdminTitles() {
  const [titles, setTitles] = useState([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState("");

  const [form, setForm] = useState(EMPTY_FORM);
  const [showForm, setShowForm] = useState(false);
  const [editingId, setEditingId] = useState(null);
  const [saving, setSaving] = useState(false);
  const [message, setMessage] = useState("");

  // READ: load titles from MySQL
  async function loadTitles() {
    try {
      setLoading(true);
      const response = await api.get("/admin/titles", { params: { q: search } });
      setTitles(response.data);
    } catch (err) {
      setMessage(errorMessage(err, "Unable to load titles."));
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    loadTitles();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [search]);

  function handleChange(event) {
    const { name, value } = event.target;
    setForm((previous) => ({ ...previous, [name]: value }));
  }

  // CREATE and UPDATE: one function handles both
  async function handleSave(event) {
    event.preventDefault();

    try {
      setSaving(true);
      setMessage("");

      if (editingId !== null) {
        await api.put(`/admin/titles/${editingId}`, form);
        setMessage("Title updated successfully.");
      } else {
        await api.post("/admin/titles", form);
        setMessage("Title saved successfully.");
      }

      handleCancelEdit(false);
      await loadTitles();
    } catch (err) {
      setMessage(errorMessage(err, "Unable to save the title."));
    } finally {
      setSaving(false);
    }
  }

  // Puts a title's current values into the form
  function handleEdit(title) {
    setEditingId(title.id);
    setShowForm(true);
    setMessage("");
    setForm({
      title: title.title,
      type: title.type,
      year: title.year ? String(title.year) : "",
      genres: title.genres || "",
      runtime: title.runtime ? String(title.runtime) : "",
      poster_url: title.poster_url || "",
      overview: title.overview || ""
    });
  }

  function handleCancelEdit(clearMessage = true) {
    setEditingId(null);
    setShowForm(false);
    setForm(EMPTY_FORM);

    if (clearMessage) {
      setMessage("");
    }
  }

  // DELETE: remove a title after confirming
  async function handleDelete(id) {
    const confirmed = window.confirm(
      "Delete this title? Diary entries, reviews and list items for it will be removed too."
    );

    if (!confirmed) {
      return;
    }

    try {
      await api.delete(`/admin/titles/${id}`);

      if (editingId === id) {
        handleCancelEdit();
      }

      setMessage("Title deleted successfully.");
      await loadTitles();
    } catch (err) {
      setMessage(errorMessage(err, "Unable to delete the title."));
    }
  }
  // Searches TMDB and saves the results (Part 14)
  async function handleImport() {
    const query = window.prompt("Search TMDB for a film or series:");

    if (!query) {
        return;
    }

    try {
        setMessage("Importing from TMDB...");
        const response = await api.post("/admin/titles/import", { query });
        setMessage(response.data.message);
        await loadTitles();
    } catch (err) {
        setMessage(errorMessage(err, "Unable to import from TMDB."));
    }
    } 

  return (
    <div>
      <div className="flex items-center justify-between">
        <h1 className="heading text-3xl">Titles</h1>
        <div className="flex gap-3">
          <button type="button" onClick={handleImport} className="btn-secondary"> Import from TMDB</button>
          <button
            type="button"
            onClick={() => (showForm ? handleCancelEdit() : setShowForm(true))}
            className="btn-primary"
          >
            {showForm ? "Close form" : "Add title"}
          </button>
        </div>
      </div>

      {showForm && (
        <form
          onSubmit={handleSave}
          className="mt-6 grid grid-cols-2 gap-4 rounded-xl border border-line bg-surface p-6"
        >
          <h2 className="col-span-2 font-display text-xl font-semibold">
            {editingId !== null ? "Edit title" : "Add new title"}
          </h2>

          <div>
            <label className="label">Title</label>
            <input name="title" value={form.title} onChange={handleChange} required className="input" />
          </div>

          <div>
            <label className="label">Type</label>
            <select name="type" value={form.type} onChange={handleChange} className="input">
              <option value="film">Film</option>
              <option value="series">Series</option>
            </select>
          </div>

          <div>
            <label className="label">Year</label>
            <input name="year" type="number" value={form.year} onChange={handleChange} className="input" />
          </div>

          <div>
            <label className="label">Runtime (minutes)</label>
            <input name="runtime" type="number" min="1" value={form.runtime} onChange={handleChange} className="input" />
          </div>

          <div>
            <label className="label">Genres (comma separated)</label>
            <input name="genres" value={form.genres} onChange={handleChange} placeholder="Drama, Thriller" className="input" />
          </div>

          <div>
            <label className="label">Poster URL</label>
            <input name="poster_url" value={form.poster_url} onChange={handleChange} placeholder="https://..." className="input" />
          </div>

          <div className="col-span-2">
            <label className="label">Overview</label>
            <textarea name="overview" rows="3" value={form.overview} onChange={handleChange} className="input" />
          </div>

          <div className="col-span-2 flex items-center gap-3">
            <button type="submit" disabled={saving} className="btn-primary">
              {saving ? "Saving..." : editingId !== null ? "Update title" : "Save title"}
            </button>
            <button type="button" onClick={() => handleCancelEdit()} className="btn-secondary">
              Cancel
            </button>
          </div>
        </form>
      )}

      {message && <p className="mt-4 text-sm text-lavender">{message}</p>}

      <div className="relative mt-6 w-80">
        <Icon name="search" className="absolute left-3 top-1/2 -translate-y-1/2 text-muted" />
        <input
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          placeholder="Search titles"
          className="input pl-9"
        />
      </div>

      {loading ? (
        <p className="mt-6 text-muted">Loading titles...</p>
      ) : (
        <table className="admin-table mt-4">
          <thead>
            <tr>
              <th>Title</th>
              <th>Year</th>
              <th>Type</th>
              <th>Actions</th>
            </tr>
          </thead>
          <tbody>
            {titles.map((title) => (
              <tr key={title.id}>
                <td>
                  <div className="flex items-center gap-3">
                    <img src={title.poster_url} alt="" className="h-10 w-7 rounded object-cover" />
                    {title.title}
                  </div>
                </td>
                <td>{title.year}</td>
                <td className="capitalize">{title.type}</td>
                <td>
                  <div className="flex gap-3">
                    <button type="button" onClick={() => handleEdit(title)} aria-label="Edit" className="text-muted hover:text-snow">
                      <Icon name="pencil" />
                    </button>
                    <button type="button" onClick={() => handleDelete(title.id)} aria-label="Delete" className="text-muted hover:text-danger">
                      <Icon name="trash" />
                    </button>
                  </div>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      )}
    </div>
  );
}
