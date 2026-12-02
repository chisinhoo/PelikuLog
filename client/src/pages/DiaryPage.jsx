import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import api, { errorMessage } from "../services/api";
import DiaryTable from "../components/DiaryTable";
import LogModal from "../components/LogModal";
import ConfirmModal from "../components/ConfirmModal";
import Toast from "../components/Toast";
import { STATUSES } from "../utils/format";

const TABS = [{ value: "all", label: "All" }, ...STATUSES];

// mode="diary" opens on "All". mode="watchlist" opens on "Plan to watch".
export default function DiaryPage({ mode }) {
  const isWatchlist = mode === "watchlist";

  const [entries, setEntries] = useState([]);
  const [loading, setLoading] = useState(true);
  const [tab, setTab] = useState(isWatchlist ? "plan" : "all");
  const [editing, setEditing] = useState(null);
  const [toast, setToast] = useState(null);
  const [deleting, setDeleting] = useState(null);

  async function loadDiary() {
    try {
      const response = await api.get("/diary");
      setEntries(response.data);
    } catch (err) {
      setToast({ text: errorMessage(err, "Unable to load your diary."), error: true });
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    loadDiary();
  }, []);

  // The page is used for two routes, so reset the tab when the route changes
  useEffect(() => {
    setTab(isWatchlist ? "plan" : "all");
  }, [isWatchlist]);

  async function handleStatusChange(entry, status) {
    try {
      await api.put(`/diary/${entry.id}`, {
        status,
        rating: entry.rating,
        watched_on: entry.watched_on
      });
      await loadDiary();
    } catch (err) {
      setToast({ text: errorMessage(err, "Unable to change the status."), error: true });
    }
  }

  // Runs after "Remove" is clicked in the pop-up
  async function confirmDelete() {
    try {
      await api.delete(`/diary/${deleting.id}`);
      setToast({ text: `${deleting.title} was removed from your diary.` });
      setDeleting(null);
      await loadDiary();
    } catch (err) {
      setToast({ text: errorMessage(err, "Unable to remove the entry."), error: true });
      setDeleting(null);
    }
  }

  function count(value) {
    return value === "all"
      ? entries.length
      : entries.filter((entry) => entry.status === value).length;
  }

  const shown = tab === "all" ? entries : entries.filter((entry) => entry.status === tab);

  return (
    <div className="page">
      <div className="flex items-center justify-between">
        <h1 className="heading">{isWatchlist ? "Watchlist" : "Diary"}</h1>
        <Link to={isWatchlist ? "/diary" : "/watchlist"} className="link">
          {isWatchlist ? "View diary" : "View watchlist"}
        </Link>
      </div>

      <div className="mt-6 flex gap-6 border-b border-line text-sm">
        {TABS.map((item) => (
          <button
            key={item.value}
            type="button"
            onClick={() => setTab(item.value)}
            className={`-mb-px border-b-2 pb-2 ${
              tab === item.value ? "border-garnet text-snow" : "border-transparent text-muted hover:text-snow"
            }`}
          >
            {item.label} <span className="text-xs text-muted">{count(item.value)}</span>
          </button>
        ))}
      </div>



      <div className="mt-6">
        {loading ? (
          <p className="text-muted">Loading...</p>
        ) : shown.length === 0 ? (
          <div>
            <p className="text-sm text-muted">Nothing logged yet. Search for a film to log your first one.</p>
            <Link to="/browse" className="btn-primary mt-4 inline-block">Browse films</Link>
          </div>
        ) : (
          <DiaryTable
            entries={shown}
            editable
            onStatusChange={handleStatusChange}
            onEdit={setEditing}
            onDelete={setDeleting}
          />
        )}
      </div>

      {editing && (
        <LogModal
          titleId={editing.title_id}
          titleName={editing.title}
          entry={editing}
          onClose={() => setEditing(null)}
          onSaved={(text) => {
            setEditing(null);
            setToast({ text });
            loadDiary();
          }}
        />
      )}

      {deleting && (
        <ConfirmModal
          title={`Remove ${deleting.title}?`}
          message="It will be removed from your diary, with your rating and watch date."
          confirmText="Remove"
          onConfirm={confirmDelete}
          onClose={() => setDeleting(null)}
        />
      )}

      {toast && <Toast toast={toast} onClose={() => setToast(null)} />}
    </div>
  );
}
