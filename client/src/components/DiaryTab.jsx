import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import api, { errorMessage } from "../services/api";
import DiaryTable from "./DiaryTable";
import LogModal from "./LogModal";
import ConfirmModal from "./ConfirmModal";
import Toast from "./Toast";
import ProfileFilters from "./ProfileFilters";
import { announceChange, useOnChange } from "../utils/events";
import LoadMore from "./LoadMore";
import { useLikes } from "../context/LikesContext";

// How many diary entries show before "Load more"
const PAGE_SIZE = 25;

const SORTS = [
  { value: "recent", label: "Recently logged" },
  { value: "watched", label: "Watch date" },
  { value: "rating", label: "Your rating" },
  { value: "newest", label: "Newest" },
  { value: "oldest", label: "Oldest" },
  { value: "title", label: "Title A to Z" }
];

// How to compare two entries for each sort (missing values go last)
function compare(sort, a, b) {
  if (sort === "watched") return String(b.watched_on || "").localeCompare(String(a.watched_on || ""));
  if (sort === "rating") return (Number(b.rating) || 0) - (Number(a.rating) || 0);
  if (sort === "newest") return (b.year || 0) - (a.year || 0);
  if (sort === "oldest") return (a.year || 9999) - (b.year || 9999);
  if (sort === "title") return a.title.localeCompare(b.title);
  return String(b.updated_at).localeCompare(String(a.updated_at));
}

// The Diary tab of a profile: the clapperboard table of what the person watched
// (the watchlist has its own tab). On your own profile you can edit and remove entries.
export default function DiaryTab({ username, isMe }) {
  const { setLiked } = useLikes();
  const [entries, setEntries] = useState(null);
  const [sort, setSort] = useState("recent");
  const [genre, setGenre] = useState("");
  const [rating, setRating] = useState(0); // 0 means every rating
  const [limit, setLimit] = useState(PAGE_SIZE);
  const [editing, setEditing] = useState(null);

  // A new sort or filter starts again from the first 25
  useEffect(() => {
    setLimit(PAGE_SIZE);
  }, [sort, genre, rating]);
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

  // A log saved anywhere (for example from the navbar's +) shows up right away
  useOnChange(loadDiary);

  async function handleStatusChange(entry, newStatus) {
    try {
      await api.put(`/diary/${entry.id}`, {
        status: newStatus,
        rating: entry.rating,
        watched_on: entry.watched_on
      });
      setToast({ text: `${entry.title} was updated.` });
      announceChange();
    } catch (err) {
      setToast({ text: errorMessage(err, "Unable to change the status."), error: true });
    }
  }

  // Runs after "Remove" is clicked in the pop-up
  async function confirmDelete() {
    try {
      await api.delete(`/diary/${deleting.id}`);
      setLiked(deleting.title_id, false);
      setToast({ text: `${deleting.title} was removed from your diary.` });
      setDeleting(null);
      announceChange();
    } catch (err) {
      setToast({ text: errorMessage(err, "Unable to remove the entry."), error: true });
      setDeleting(null);
    }
  }

  if (!entries) return <p className="text-sm text-muted">Loading...</p>;

  const shown = entries
    .filter((entry) => !genre || (entry.genres || "").includes(genre))
    .filter((entry) => !rating || Number(entry.rating) === rating)
    .sort((a, b) => compare(sort, a, b));

  return (
    <div>
      <ProfileFilters
        sorts={SORTS}
        sort={sort}
        onSort={setSort}
        genre={genre}
        onGenre={setGenre}
        rating={rating}
        onRating={setRating}
      >
        <p className="text-sm text-muted">
          <strong className="text-snow">{entries.length.toLocaleString()}</strong> logged
        </p>
      </ProfileFilters>

      {entries.length === 0 ? (
        <div>
          <p className="text-sm text-muted">Nothing logged yet.</p>
          {isMe && <Link to="/browse" className="btn-primary mt-4 inline-block">Browse films</Link>}
        </div>
      ) : shown.length === 0 ? (
        <p className="text-sm text-muted">Nothing matches these filters.</p>
      ) : (
        <>
          <DiaryTable
            entries={shown.slice(0, limit)}
            editable={isMe}
            onStatusChange={handleStatusChange}
            onEdit={setEditing}
            onDelete={setDeleting}
          />
          {shown.length > limit && <LoadMore onClick={() => setLimit(limit + PAGE_SIZE)} />}
        </>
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
          message="It will be removed from your diary, together with your rating, watch date, review and like."
          confirmText="Remove"
          onConfirm={confirmDelete}
          onClose={() => setDeleting(null)}
        />
      )}

      {toast && <Toast toast={toast} onClose={() => setToast(null)} />}
    </div>
  );
}
