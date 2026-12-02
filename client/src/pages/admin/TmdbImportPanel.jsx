import { useState } from "react";
import api, { errorMessage } from "../../services/api";
import Icon from "../../components/Icon";

// Search TMDB and add titles one by one
export default function TmdbImportPanel({ onClose, onAdded }) {
  const [query, setQuery] = useState("");
  const [results, setResults] = useState([]);
  const [searched, setSearched] = useState("");
  const [searching, setSearching] = useState(false);
  const [adding, setAdding] = useState(null);
  const [error, setError] = useState("");

  async function handleSearch(event) {
    event.preventDefault();
    if (!query.trim()) return;

    try {
      setSearching(true);
      setError("");
      const response = await api.get("/admin/tmdb/search", { params: { q: query } });
      setResults(response.data);
      setSearched(query.trim());
    } catch (err) {
      setError(errorMessage(err, "Unable to search TMDB."));
    } finally {
      setSearching(false);
    }
  }

  async function handleAdd(item) {
    try {
      setAdding(item.tmdb_id);
      setError("");
      const response = await api.post("/admin/tmdb/add", {
        tmdb_id: item.tmdb_id,
        media_type: item.media_type
      });

      // Mark it as added in the results
      setResults(results.map((result) =>
        result.tmdb_id === item.tmdb_id ? { ...result, in_catalog: true } : result
      ));
      onAdded(response.data.message);
    } catch (err) {
      setError(errorMessage(err, "Unable to add this title."));
    } finally {
      setAdding(null);
    }
  }

  return (
    <section className="mt-6 rounded-xl border border-line bg-surface p-6">
      <div className="flex items-center justify-between">
        <h2 className="font-display text-2xl font-semibold">Import from TMDB</h2>
        <button type="button" onClick={onClose} aria-label="Close" className="text-muted hover:text-snow">
          <Icon name="x" size={20} />
        </button>
      </div>

      <form onSubmit={handleSearch} className="mt-4 flex gap-3">
        <div className="relative flex-1">
          <Icon name="search" className="absolute left-3 top-1/2 -translate-y-1/2 text-muted" />
          <input
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search a film or series, e.g. Spider-Man"
            className="input py-2.5 pl-9 text-base"
            autoFocus
          />
        </div>
        <button type="submit" disabled={searching} className="btn-primary">
          {searching ? "Searching..." : "Search TMDB"}
        </button>
      </form>

      {error && <p className="mt-3 text-base text-danger">{error}</p>}

      {searched && results.length === 0 && !searching && (
        <p className="mt-4 text-base text-muted">No films or series found for "{searched}".</p>
      )}

      {results.length > 0 && (
        <ul className="mt-4 max-h-[420px] divide-y divide-line overflow-y-auto pr-4">
          {results.map((item) => (
            <li key={`${item.media_type}-${item.tmdb_id}`} className="flex items-center gap-4 py-3">
              <img
                src={item.poster_url || "https://placehold.co/92x138/14122A/A9A4C9?text=?"}
                alt=""
                className="h-16 w-11 rounded object-cover"
              />
              <div className="flex-1">
                <p className="text-base font-semibold">{item.title}</p>
                <p className="text-sm text-muted">
                  {item.year || "Unknown year"}, {item.type === "film" ? "Film" : "Series"}
                </p>
              </div>
              {item.in_catalog ? (
                <span className="text-sm text-muted">In catalog</span>
              ) : (
                <button
                  type="button"
                  disabled={adding === item.tmdb_id}
                  onClick={() => handleAdd(item)}
                  className="btn-success"
                >
                  {adding === item.tmdb_id ? "Adding..." : "Add"}
                </button>
              )}
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}
