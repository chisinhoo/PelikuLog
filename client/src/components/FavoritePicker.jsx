import { useEffect, useState } from "react";
import api from "../services/api";
import Modal from "./Modal";

// Search pop-up for a favorite spot. kind is "film" or "series".
export default function FavoritePicker({ kind, onPick, onClose }) {
  const [search, setSearch] = useState("");
  const [results, setResults] = useState([]);
  const word = kind === "film" ? "film" : "series";

  // Searches 0.3 seconds after you stop typing
  useEffect(() => {
    if (search.trim().length < 2) {
      setResults([]);
      return undefined;
    }

    const timer = setTimeout(() => {
      api.get("/titles", { params: { q: search.trim(), type: kind, page: 1 } })
        .then((response) => setResults(response.data.titles.slice(0, 8)))
        .catch(console.error);
    }, 300);

    return () => clearTimeout(timer);
  }, [search, kind]);

  return (
    <Modal title={`Add a favorite ${word}`} onClose={onClose}>
      <input
        autoFocus
        value={search}
        onChange={(e) => setSearch(e.target.value)}
        placeholder={`Search a ${word}`}
        className="input"
      />

      <ul className="mt-3 max-h-80 overflow-y-auto">
        {results.map((title) => (
          <li key={title.id}>
            <button
              type="button"
              onClick={() => onPick(title)}
              className="flex w-full items-center gap-3 rounded-lg p-2 text-left hover:bg-surface"
            >
              <img src={title.poster_url} alt="" className="h-12 w-8 rounded object-cover" />
              <span className="font-semibold">{title.title}</span>
              <span className="text-sm text-muted">{title.year}</span>
            </button>
          </li>
        ))}
      </ul>

      {search.trim().length >= 2 && results.length === 0 && (
        <p className="mt-3 text-sm text-muted">No {word} found.</p>
      )}
    </Modal>
  );
}
