import { useEffect, useRef, useState } from "react";
import { useLocation, useNavigate } from "react-router-dom";
import api from "../services/api";
import Icon from "./Icon";
import { useAuth } from "../context/AuthContext";
import { useOnSearchResults } from "../utils/events";

const MAX_RECENT = 8;

// Recent searches are kept in this browser, separately for each account (or for visitors)
function storageKey(user) {
  return `pelikulog-recent-searches-${user ? user.id : "guest"}`;
}

function readRecent(key) {
  try {
    return JSON.parse(localStorage.getItem(key)) || [];
  } catch {
    return [];
  }
}

function writeRecent(key, list) {
  try {
    localStorage.setItem(key, JSON.stringify(list));
  } catch {
    // Storage can be blocked (private windows); recent searches just won't be kept
  }
}

// The navbar's search box: suggestions while typing, recent searches when empty.
// onDone runs after a search or a pick (the phone menu uses it to close itself).
export default function SearchBox({ onDone }) {
  const { user } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const key = storageKey(user);
  const boxRef = useRef(null);

  const [text, setText] = useState(() => new URLSearchParams(location.search).get("q") || "");
  const [open, setOpen] = useState(false);
  const [suggestions, setSuggestions] = useState([]);
  const [recent, setRecent] = useState(() => readRecent(key));

  // Another account logged in: show its recent searches
  useEffect(() => {
    setRecent(readRecent(key));
  }, [key]);

  // On Browse, the box shows what was searched (also after Back)
  useEffect(() => {
    if (location.pathname !== "/browse") return;
    const q = new URLSearchParams(location.search).get("q");
    if (q !== null) setText(q);
  }, [location.pathname, location.search]);

  // Found something: empty the box. Found nothing: keep the text so it can be fixed.
  useOnSearchResults(({ q, total }) => {
    if (total > 0) setText((current) => (current.trim() === q ? "" : current));
  });

  // Suggestions, a moment after typing stops
  useEffect(() => {
    const q = text.trim();
    if (q.length < 2) return undefined;

    const timer = setTimeout(() => {
      api.get("/titles", { params: { q, limit: 6, suggest: 1 } })
        .then((response) => setSuggestions(response.data.titles || []))
        .catch(() => setSuggestions([]));
    }, 250);

    return () => clearTimeout(timer);
  }, [text]);

  // A click or tap outside closes the dropdown
  useEffect(() => {
    function closeOutside(event) {
      if (boxRef.current && !boxRef.current.contains(event.target)) setOpen(false);
    }

    document.addEventListener("pointerdown", closeOutside);
    return () => document.removeEventListener("pointerdown", closeOutside);
  }, []);

  function remember(value) {
    const next = [value, ...recent.filter((item) => item.toLowerCase() !== value.toLowerCase())].slice(0, MAX_RECENT);
    setRecent(next);
    writeRecent(key, next);
  }

  function forget(value) {
    const next = recent.filter((item) => item !== value);
    setRecent(next);
    writeRecent(key, next);
  }

  function clearAll() {
    setRecent([]);
    writeRecent(key, []);
  }

  // Shows every result on Browse (the box empties if something is found)
  function search(value) {
    const q = value.trim();
    if (!q) return;

    remember(q);
    setText(q);
    setOpen(false);
    navigate(`/browse?q=${encodeURIComponent(q)}`);
    if (onDone) onDone();
  }

  // Opens a suggested title
  function openTitle(title) {
    remember(title.title);
    setText("");
    setOpen(false);
    navigate(`/titles/${title.id}`);
    if (onDone) onDone();
  }

  const q = text.trim();
  const shown = q.length >= 2 ? suggestions : [];
  const showRecent = open && q.length === 0 && recent.length > 0;
  const showSuggestions = open && shown.length > 0;

  return (
    <div ref={boxRef} className="relative w-full">
      <form
        onSubmit={(e) => {
          e.preventDefault();
          search(text);
        }}
        className="relative"
      >
        <Icon name="search" className="absolute left-3 top-1/2 -translate-y-1/2 text-muted" />
        <input
          value={text}
          onChange={(e) => {
            setText(e.target.value);
            setOpen(true);
          }}
          onFocus={() => setOpen(true)}
          onKeyDown={(e) => e.key === "Escape" && setOpen(false)}
          placeholder="Search a film or series"
          aria-label="Search a film or series"
          autoComplete="off"
          className="input pl-9 pr-8"
        />
        {text && (
          <button
            type="button"
            onClick={() => {
              setText("");
              setOpen(true);
            }}
            aria-label="Clear the search"
            className="absolute right-2 top-1/2 -translate-y-1/2 rounded p-1 text-muted hover:text-snow"
          >
            <Icon name="x" size={14} />
          </button>
        )}
      </form>

      {(showRecent || showSuggestions) && (
        <div className="absolute left-0 right-0 top-full z-50 mt-1 overflow-hidden rounded-lg border border-line bg-surface shadow-xl">
          {/* RECENT SEARCHES: when the box is empty */}
          {showRecent && (
            <>
              <div className="flex items-center justify-between px-3 pb-1 pt-2.5 text-[11px] uppercase tracking-wider text-muted">
                Recent searches
                <button type="button" onClick={clearAll} className="normal-case tracking-normal hover:text-snow">
                  Clear all
                </button>
              </div>
              <ul className="pb-1">
                {recent.map((item) => (
                  <li key={item} className="flex items-center hover:bg-raised">
                    <button
                      type="button"
                      onClick={() => search(item)}
                      className="flex min-w-0 flex-1 items-center gap-2.5 px-3 py-2 text-left text-sm"
                    >
                      <Icon name="clock" size={14} className="shrink-0 text-muted" />
                      <span className="truncate">{item}</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => forget(item)}
                      aria-label={`Remove ${item} from recent searches`}
                      className="px-3 py-2 text-muted hover:text-danger"
                    >
                      <Icon name="x" size={13} />
                    </button>
                  </li>
                ))}
              </ul>
            </>
          )}

          {/* SUGGESTIONS: while typing */}
          {showSuggestions && (
            <ul>
              {shown.map((title) => (
                <li key={title.id}>
                  <button
                    type="button"
                    onClick={() => openTitle(title)}
                    className="flex w-full items-center gap-3 px-3 py-2 text-left hover:bg-raised"
                  >
                    {title.poster_url ? (
                      <img src={title.poster_url} alt="" className="h-12 w-8 shrink-0 rounded object-cover" />
                    ) : (
                      <span className="h-12 w-8 shrink-0 rounded bg-night" />
                    )}
                    <span className="min-w-0">
                      <span className="block truncate text-sm">{title.title}</span>
                      <span className="text-xs text-muted">
                        {title.year ? `${title.year} · ` : ""}{title.type === "film" ? "Film" : "Series"}
                      </span>
                    </span>
                  </button>
                </li>
              ))}
              <li>
                <button
                  type="button"
                  onClick={() => search(text)}
                  className="w-full border-t border-line px-3 py-2.5 text-left text-sm text-lavender hover:bg-raised"
                >
                  See all results for "{q}"
                </button>
              </li>
            </ul>
          )}
        </div>
      )}
    </div>
  );
}
