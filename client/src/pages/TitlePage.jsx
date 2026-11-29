import { useEffect, useState } from "react";
import { useNavigate, useParams } from "react-router-dom";
import api, { errorMessage } from "../services/api";
import { useAuth } from "../context/AuthContext";
import StarRating from "../components/StarRating";
import StatusBadge from "../components/StatusBadge";
import LogModal from "../components/LogModal";
import { formatRuntime } from "../utils/format";
import TitleReviews from "../components/TitleReviews";

export default function TitlePage() {
  const { id } = useParams();
  const { user } = useAuth();
  const navigate = useNavigate();

  const [title, setTitle] = useState(null);
  const [entry, setEntry] = useState(null);
  const [showLog, setShowLog] = useState(false);
  const [error, setError] = useState("");
  const [message, setMessage] = useState("");

  async function loadTitle() {
    try {
      const response = await api.get(`/titles/${id}`);
      setTitle(response.data);
    } catch (err) {
      setError(errorMessage(err, "Unable to load this title."));
    }
  }

  async function loadEntry() {
    if (!user) return;
    const response = await api.get(`/diary/title/${id}`);
    setEntry(response.data);
  }

  useEffect(() => {
    loadTitle();
    loadEntry().catch(console.error);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [id, user]);

  // Guests are sent to log in first
  function requireLogin() {
    if (!user) {
      navigate("/login", { state: { from: `/titles/${id}` } });
      return false;
    }
    return true;
  }

  async function addToWatchlist() {
    if (!requireLogin()) return;

    try {
      await api.post("/diary", { title_id: Number(id), status: "plan" });
      setMessage("Added to your watchlist.");
      await loadEntry();
    } catch (err) {
      setMessage(errorMessage(err, "Unable to add to watchlist."));
    }
  }

  async function handleLogSaved() {
    setShowLog(false);
    setMessage("Diary updated.");
    await loadEntry();
  }

  if (error) return <p className="page text-danger">{error}</p>;
  if (!title) return <p className="page text-muted">Loading...</p>;

  const meta = [
    title.year,
    title.type === "series" ? "Series" : null,
    title.genres,
    formatRuntime(title.runtime, title.type)
  ].filter(Boolean).join(", ");

  return (
    <div className="page">
      <div className="grid grid-cols-[300px_1fr] gap-10">
        <img
          src={title.poster_url || "https://placehold.co/300x450/14122A/A9A4C9?text=No+poster"}
          alt={title.title}
          className="aspect-[2/3] w-full rounded object-cover"
        />

        <section>
          <h1 className="heading">{title.title}</h1>
          <p className="mt-2 text-muted">{meta}</p>

          <div className="mt-3 flex items-center gap-2 text-sm">
            <StarRating value={title.avg_rating} />
            {title.avg_rating ? (
              <span className="text-muted">
                <strong className="text-snow">{Number(title.avg_rating).toFixed(1)}</strong>{" "}
                from {title.review_count} ratings
              </span>
            ) : (
              <span className="text-muted">No ratings yet</span>
            )}
          </div>

          <p className="mt-5 max-w-2xl leading-7">{title.overview}</p>

          <div className="mt-6 flex flex-wrap items-center gap-3">
            <button
              type="button"
              onClick={() => requireLogin() && setShowLog(true)}
              className="btn-primary"
            >
              {entry ? "Edit log" : "Log film"}
            </button>

            {!entry && (
              <button type="button" onClick={addToWatchlist} className="btn-secondary">
                Add to watchlist
              </button>
            )}

            {entry && (
              <span className="flex items-center gap-2 text-sm text-muted">
                In your diary: <StatusBadge status={entry.status} />
              </span>
            )}
          </div>

          {message && <p className="mt-3 text-sm text-lavender">{message}</p>}
        </section>
      </div>

      <TitleReviews titleId={title.id} onChange={loadTitle} />

      {showLog && (
        <LogModal
          titleId={title.id}
          titleName={title.title}
          entry={entry}
          onClose={() => setShowLog(false)}
          onSaved={handleLogSaved}
        />
      )}
    </div>
  );
}
