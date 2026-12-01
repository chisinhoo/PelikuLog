import { useEffect, useState } from "react";
import api, { errorMessage } from "../../services/api";
import Icon from "../../components/Icon";
import ConfirmModal from "../../components/ConfirmModal";
import Toast from "../../components/Toast";
import Tabs from "../../components/Tabs";
import TmdbImportPanel from "./TmdbImportPanel";

const EMPTY_FORM = {
  title: "",
  type: "film",
  year: "",
  genres: "",
  runtime: "",
  poster_url: "",
  overview: ""
};

// How many titles the table shows at first, and how many more each click loads
const PAGE_SIZE = 50;

export default function AdminTitles() {
  const [titles, setTitles] = useState([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState("");
  const [type, setType] = useState(""); // "", "film" or "series"
  const [sort, setSort] = useState("newest");
  const [limit, setLimit] = useState(PAGE_SIZE);
  const [counts, setCounts] = useState({ all: 0, film: 0, series: 0 });

  const [form, setForm] = useState(EMPTY_FORM);
  const [panel, setPanel] = useState(null); // null, "form" or "tmdb"
  const [editingId, setEditingId] = useState(null);
  const [saving, setSaving] = useState(false);
  const [deleting, setDeleting] = useState(null);
  const [toast, setToast] = useState(null);

  // READ: load titles from MySQL.
  // "loading" is only true the first time, so the table stays on screen
  // while it refreshes (otherwise the page jumps to the top after a delete).
  async function loadTitles() {
    try {
      const response = await api.get("/admin/titles", { params: { q: search, type, sort, limit } });
      setTitles(response.data.titles);
      setCounts(response.data.counts);
    } catch (err) {
      setToast({ text: errorMessage(err, "Unable to load titles."), error: true });
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    loadTitles();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [search, type, sort, limit]);

  function handleChange(event) {
    const { name, value } = event.target;
    setForm((previous) => ({ ...previous, [name]: value }));
  }

  // CREATE and UPDATE: one function handles both
  async function handleSave(event) {
    event.preventDefault();

    try {
      setSaving(true);

      if (editingId !== null) {
        await api.put(`/admin/titles/${editingId}`, form);
        setToast({ text: `${form.title} was updated.` });
      } else {
        await api.post("/admin/titles", form);
        setToast({ text: `${form.title} was added.` });
      }

      handleCancelEdit();
      await loadTitles();
    } catch (err) {
      setToast({ text: errorMessage(err, "Unable to save the title."), error: true });
    } finally {
      setSaving(false);
    }
  }

  // Puts a title's current values into the form
  function handleEdit(title) {
    setEditingId(title.id);
    setPanel("form");
    setForm({
      title: title.title,
      type: title.type,
      year: title.year ? String(title.year) : "",
      genres: title.genres || "",
      runtime: title.runtime ? String(title.runtime) : "",
      poster_url: title.poster_url || "",
      overview: title.overview || ""
    });
    window.scrollTo({ top: 0, behavior: "smooth" });
  }

  function handleCancelEdit() {
    setEditingId(null);
    setPanel(null);
    setForm(EMPTY_FORM);
  }

  // DELETE: runs after the admin confirms in the popup
  async function confirmDelete() {
    try {
      await api.delete(`/admin/titles/${deleting.id}`);

      if (editingId === deleting.id) {
        handleCancelEdit();
      }

      setToast({ text: `${deleting.title} was deleted.` });
      setDeleting(null);
      await loadTitles();
    } catch (err) {
      setToast({ text: errorMessage(err, "Unable to delete the title."), error: true });
      setDeleting(null);
    }
  }

  function togglePanel(name) {
    setEditingId(null);
    setForm(EMPTY_FORM);
    setPanel(panel === name ? null : name);
  }

  return (
    <div>
      <div className="flex items-center justify-between">
        <h1 className="heading">Titles</h1>
        <div className="flex gap-3">
          <button type="button" onClick={() => togglePanel("tmdb")} className="btn-secondary">
            {panel === "tmdb" ? "Close TMDB search" : "Import from TMDB"}
          </button>
          <button type="button" onClick={() => togglePanel("form")} className="btn-primary">
            {panel === "form" ? "Close form" : "Add title"}
          </button>
        </div>
      </div>

      {panel === "tmdb" && (
        <TmdbImportPanel
          onClose={() => setPanel(null)}
          onAdded={(message) => {
            setToast({ text: message });
            loadTitles();
          }}
        />
      )}

      {panel === "form" && (
        <form
          onSubmit={handleSave}
          className="mt-6 grid grid-cols-2 gap-4 rounded-xl border border-line bg-surface p-6 text-base"
        >
          <h2 className="col-span-2 font-display text-2xl font-semibold">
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
            <button type="button" onClick={handleCancelEdit} className="btn-secondary">
              Cancel
            </button>
          </div>
        </form>
      )}

      <div className="mt-8">
        <Tabs
          value={type}
          onChange={(value) => { setType(value); setLimit(PAGE_SIZE); }}
          tabs={[
            { value: "", label: "All", count: counts.all },
            { value: "film", label: "Films", count: counts.film },
            { value: "series", label: "Series", count: counts.series }
          ]}
        />
      </div>

      <div className="mt-6 flex items-center gap-4">
        <div className="relative w-96">
          <Icon name="search" className="absolute left-3 top-1/2 -translate-y-1/2 text-muted" />
          <input
            value={search}
            onChange={(e) => { setSearch(e.target.value); setLimit(PAGE_SIZE); }}
            placeholder="Search titles"
            className="input py-2.5 pl-9 text-base"
          />
        </div>

        <select
          value={sort}
          onChange={(e) => { setSort(e.target.value); setLimit(PAGE_SIZE); }}
          aria-label="Sort titles"
          className="input w-56 py-2.5"
        >
          <option value="newest">Newest added</option>
          <option value="oldest">Oldest added</option>
          <option value="title">Title A to Z</option>
          <option value="year">Year (newest first)</option>
          <option value="year-oldest">Year (oldest first)</option>
        </select>
      </div>

      {loading ? (
        <p className="mt-6 text-base text-muted">Loading titles...</p>
      ) : (
        // table-fixed + these widths keep Year, Type and Actions close to the title
        <table className="admin-table mt-6 table-fixed">
          <thead>
            <tr>
              <th className="w-[40%]">Title</th>
              <th className="w-[10%]">Year</th>
              <th className="w-[12%]">Type</th>
              <th>Actions</th>
            </tr>
          </thead>
          <tbody>
            {titles.map((title) => (
              <tr key={title.id}>
                <td>
                  <div className="flex items-center gap-3">
                    <img src={title.poster_url} alt="" className="h-14 w-10 rounded object-cover" />
                    <span className="font-semibold">{title.title}</span>
                    {/* Where the title came from: imported from TMDB or added by hand */}
                    <span
                      className={`shrink-0 rounded border px-1.5 text-xs ${
                        title.tmdb_id ? "border-line text-muted" : "border-gold/60 text-gold"
                      }`}
                    >
                      {title.tmdb_id ? "TMDB" : "Manual"}
                    </span>
                  </div>
                </td>
                <td>{title.year}</td>
                <td className="capitalize">{title.type}</td>
                <td>
                  <div className="flex gap-2">
                    <button type="button" onClick={() => handleEdit(title)} className="btn-view">
                      Edit
                    </button>
                    <button type="button" onClick={() => setDeleting(title)} className="btn-delete">
                      Delete
                    </button>
                  </div>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      )}

      {!loading && titles.length < (type ? counts[type] : counts.all) && (
        <div className="mt-6 flex items-center justify-center gap-4">
          <span className="text-sm text-muted">
            Showing {titles.length} of {(type ? counts[type] : counts.all).toLocaleString()}
          </span>
          <button type="button" onClick={() => setLimit(limit + PAGE_SIZE)} className="btn-secondary">
            Load 50 more
          </button>
        </div>
      )}

      {deleting && (
        <ConfirmModal
          title={`Delete ${deleting.title}?`}
          message="Diary entries, reviews and list items for this title will be deleted too. This cannot be undone."
          confirmText="Delete title"
          onConfirm={confirmDelete}
          onClose={() => setDeleting(null)}
        />
      )}

      {toast && <Toast toast={toast} onClose={() => setToast(null)} />}
    </div>
  );
}
