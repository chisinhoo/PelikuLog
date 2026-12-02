import { useEffect, useState } from "react";
import api, { errorMessage } from "../services/api";
import Modal from "./Modal";
import LogModal from "./LogModal";

// The navbar's Log button: search for a film or series, then log it.
// The search is the same as Browse, so titles we don't have yet are added from TMDB.
// onDone(message) is called after the log is saved.
export default function QuickLog({ onClose, onDone }) {
  const [search, setSearch] = useState("");
  const [results, setResults] = useState([]);
  const [searching, setSearching] = useState(false);
  const [picked, setPicked] = useState(null); // { title, entry }
  const [error, setError] = useState("");

  // Searches 0.3 seconds after you stop typing
  useEffect(() => {
    if (search.trim().length < 2) {
      setResults([]);
      return undefined;
    }

    const timer = setTimeout(() => {
      setSearching(true);
      api.get("/titles", { params: { q: search.trim(), page: 1 } })
        .then((response) => setResults(response.data.titles.slice(0, 8)))
        .catch(console.error)
        .finally(() => setSearching(false));
    }, 300);

    return () => clearTimeout(timer);
  }, [search]);

  // Loads your diary entry for the title (if any), then opens the log form
  async function pick(title) {
    try {
      const response = await api.get(`/diary/title/${title.id}`);
      setPicked({ title, entry: response.data });
    } catch (err) {
      setError(errorMessage(err, "Unable to open this title."));
    }
  }

  if (picked) {
    return (
      <LogModal
        titleId={picked.title.id}
        titleName={picked.title.title}
        entry={picked.entry}
        onClose={onClose}
        onSaved={onDone}
      />
    );
  }

  return (
    <Modal title="What did you watch?" onClose={onClose}>
      <input
        autoFocus
        value={search}
        onChange={(e) => setSearch(e.target.value)}
        placeholder="Search a film or series"
        className="input"
      />

      <ul className="mt-3 max-h-80 overflow-y-auto">
        {results.map((title) => (
          <li key={title.id}>
            <button
              type="button"
              onClick={() => pick(title)}
              className="flex w-full items-center gap-3 rounded-lg p-2 text-left hover:bg-surface"
            >
              <img src={title.poster_url} alt="" className="h-12 w-8 rounded object-cover" />
              <span className="flex-1">
                <span className="font-semibold">{title.title}</span>{" "}
                <span className="text-sm text-muted">{title.year}</span>
              </span>
              <span className="text-xs text-muted">{title.type === "series" ? "Series" : "Film"}</span>
            </button>
          </li>
        ))}
      </ul>

      {searching && <p className="mt-3 text-sm text-muted">Searching...</p>}
      {!searching && search.trim().length >= 2 && results.length === 0 && (
        <p className="mt-3 text-sm text-muted">No film or series found.</p>
      )}
      {error && <p className="mt-3 text-sm text-danger">{error}</p>}
    </Modal>
  );
}
