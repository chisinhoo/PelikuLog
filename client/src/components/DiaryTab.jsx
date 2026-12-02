import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import api, { errorMessage } from "../services/api";
import DiaryTable from "./DiaryTable";
import LogModal from "./LogModal";
import ConfirmModal from "./ConfirmModal";
import Toast from "./Toast";
import Tabs from "./Tabs";

// The Diary tab of a profile: the clapperboard table of what the person watched
// (the watchlist has its own tab). On your own profile you can edit and remove entries.
export default function DiaryTab({ username, isMe }) {
  const [entries, setEntries] = useState(null);
  const [status, setStatus] = useState(""); // "", "watching" or "completed"
  const [editing, setEditing] = useState(null);
  const [deleting, setDeleting] = useState(null);
  const [toast, setToast] = useState(null);

  async function loadDiary() {
    try {
      const response = await api.get(`/users/${username}/diary`);
      setEntries(response.data.filter((entry) => entry.status !== "plan"));
    } catch (err) {
      setToast({ text: errorMessage(err, "Unable to load the diary."), error: true });
    }
  }

  useEffect(() => {
    loadDiary();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [username]);

  async function handleStatusChange(entry, newStatus) {
    try {
      await api.put(`/diary/${entry.id}`, {
        status: newStatus,
        rating: entry.rating,
        watched_on: entry.watched_on
      });
      setToast({ text: `${entry.title} was updated.` });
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

  if (!entries) return <p className="text-sm text-muted">Loading...</p>;

  const shown = status ? entries.filter((entry) => entry.status === status) : entries;

  return (
    <div>
      <div className="mb-6">
        <Tabs
          value={status}
          onChange={setStatus}
          tabs={[
            { value: "", label: "All", count: entries.length },
            { value: "watching", label: "Watching", count: entries.filter((e) => e.status === "watching").length },
            { value: "completed", label: "Completed", count: entries.filter((e) => e.status === "completed").length }
          ]}
        />
      </div>

      {shown.length === 0 ? (
        <div>
          <p className="text-sm text-muted">Nothing logged yet.</p>
          {isMe && <Link to="/browse" className="btn-primary mt-4 inline-block">Browse films</Link>}
        </div>
      ) : (
        <DiaryTable
          entries={shown}
          editable={isMe}
          onStatusChange={handleStatusChange}
          onEdit={setEditing}
          onDelete={setDeleting}
        />
      )}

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
