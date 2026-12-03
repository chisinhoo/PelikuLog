import { useEffect, useState } from "react";
import { Link, useNavigate, useParams } from "react-router-dom";
import api, { errorMessage } from "../services/api";
import { useAuth } from "../context/AuthContext";
import { useLikes } from "../context/LikesContext";
import StarRating from "../components/StarRating";
import StatusBadge from "../components/StatusBadge";
import LogModal from "../components/LogModal";
import TitleReviews from "../components/TitleReviews";
import Toast from "../components/Toast";
import Icon from "../components/Icon";
import { formatDate, formatRuntime } from "../utils/format";

const TABS = ["Cast", "Crew", "Details", "Genres"];

// Friendlier names for some TMDB crew jobs
const JOB_NAMES = {
  "Original Music Composer": "Composer",
  "Director of Photography": "Cinematography"
};

export default function TitlePage() {
  const { id } = useParams();
  const { user } = useAuth();
  const { setLiked } = useLikes();
  const navigate = useNavigate();

  const [title, setTitle] = useState(null);
  const [details, setDetails] = useState(null);
  const [entry, setEntry] = useState(null);
  const [tab, setTab] = useState("Cast");
  const [showAllCast, setShowAllCast] = useState(false);
  const [showLog, setShowLog] = useState(false);
  const [reviewsKey, setReviewsKey] = useState(0);
  const [likes, setLikes] = useState({ liked: false, like_count: 0 });
  const [toast, setToast] = useState(null);
  const [error, setError] = useState("");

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

  // Title and TMDB details load when the page opens
  useEffect(() => {
    setDetails(null);
    setTab("Cast");
    setShowAllCast(false);
    loadTitle();
    api.get(`/titles/${id}/details`)
      .then((response) => setDetails(response.data))
      .catch(() => setDetails(null));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [id]);

  // Your diary entry loads again when you log in or out
  useEffect(() => {
    loadEntry().catch(console.error);
    api.get(`/likes/title/${id}`).then((response) => setLikes(response.data)).catch(console.error);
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
      setToast({ text: `${title.title} was added to your watchlist.` });
      await loadEntry();
    } catch (err) {
      setToast({ text: errorMessage(err, "Unable to add to watchlist."), error: true });
    }
  }

  async function removeFromWatchlist() {
    try {
      await api.delete(`/diary/${entry.id}`);
      setEntry(null);
      setToast({ text: `${title.title} was removed from your watchlist.` });
    } catch (err) {
      setToast({ text: errorMessage(err, "Unable to remove from watchlist."), error: true });
    }
  }

  // Likes the title, or unlikes it when you already do
  async function toggleLike() {
    if (!requireLogin()) return;

    try {
      const response = await api.post(`/likes/title/${id}`);
      setLikes(response.data);
      setLiked(Number(id), response.data.liked);
    } catch (err) {
      setToast({ text: errorMessage(err, "Unable to like this title."), error: true });
    }
  }

  // After a log is saved or removed: your entry and the PelikuLog rating load again
  async function handleLogSaved(message) {
    setShowLog(false);
    setToast({ text: message });
    await Promise.all([loadEntry(), loadTitle()]);
    api.get(`/likes/title/${id}`).then((response) => setLikes(response.data)).catch(console.error);
    setReviewsKey((key) => key + 1);
  }

  if (error) return <p className="page text-danger">{error}</p>;
  if (!title) return <p className="page text-muted">Loading...</p>;

  const backdrop = details && details.backdrop_url;
  const runtime = formatRuntime((details && details.runtime) || title.runtime, title.type);
  const genres = details && details.genres.length > 0
    ? details.genres
    : (title.genres ? title.genres.split(",").map((genre) => genre.trim()) : []);
  const cast = details ? details.cast : [];
  const shownCast = showAllCast ? cast : cast.slice(0, 12);
  const onWatchlist = entry && entry.status === "plan";
  const logged = entry && !onWatchlist;

  // Out yet? TMDB's release date if we have it, otherwise the year
  const releaseDate = details && details.release_date;
  const released = releaseDate
    ? new Date(releaseDate) <= new Date()
    : !(title.year > new Date().getFullYear());

  return (
    <div>
      {/* BACKDROP, faded on the left, right and bottom */}
      {backdrop && (
        <div className="backdrop-wrap">
          <img src={backdrop} alt="" className="h-full w-full object-cover object-top" />
          <div className="backdrop-fade" />
        </div>
      )}

      <div className={`page ${backdrop ? "relative -mt-24 md:-mt-44" : ""}`}>
        {/* Phones and tablets: 2 columns (poster and title). Laptops: 3 columns. */}
        <div className="grid grid-cols-[110px_minmax(0,1fr)] gap-x-4 gap-y-6 md:grid-cols-[200px_minmax(0,1fr)] lg:grid-cols-[250px_minmax(0,1fr)_260px] lg:gap-x-10 lg:gap-y-0">
          {/* POSTER: spans both rows on laptops */}
          <div className="lg:row-span-2">
            <img
              src={title.poster_url || "https://placehold.co/300x450/14122A/A9A4C9?text=No+poster"}
              alt={title.title}
              className="aspect-[2/3] w-full rounded-lg object-cover shadow-2xl ring-1 ring-line"
            />
          </div>

          {/* TITLE: spans the middle and right columns,
              so the log box starts level with the director line */}
          <h1 className="self-end font-display text-3xl font-semibold leading-tight md:text-4xl lg:col-span-2 lg:self-auto lg:text-5xl">
            {title.title}
          </h1>

          {/* DIRECTOR, OVERVIEW AND TABS */}
          <section className="order-4 col-span-2 lg:order-none lg:col-span-1">
            <p className="mt-3 text-lg text-muted">
              <span className="text-snow">{title.year}</span>
              {details && details.directors.length > 0 && (
                <>
                  <span className="mx-3">|</span>
                  {details.directed_label}{" "}
                  <span className="text-snow">{details.directors.join(", ")}</span>
                </>
              )}
            </p>

            <div className="mt-3 flex flex-wrap gap-x-5 gap-y-1 text-sm text-muted">
              <span>{title.type === "series" ? "Series" : "Film"}</span>
              {runtime && <span>{runtime}</span>}
              {genres.length > 0 && <span>{genres.slice(0, 3).join(", ")}</span>}
            </div>

            {details && details.tagline && (
              <p className="mt-6 font-display text-lg italic text-muted">{details.tagline}</p>
            )}

            <p className="mt-3 max-w-2xl text-lg leading-8">{title.overview}</p>

            {/* TABS */}
            <div className="mt-10 flex gap-6 border-b border-line text-sm">
              {TABS.map((name) => (
                <button
                  key={name}
                  type="button"
                  onClick={() => setTab(name)}
                  className={`-mb-px border-b-2 pb-2 font-medium ${
                    tab === name ? "border-garnet text-snow" : "border-transparent text-muted hover:text-snow"
                  }`}
                >
                  {name}
                </button>
              ))}
            </div>

            <div className="mt-6">
              {tab === "Cast" && (
                cast.length === 0 ? (
                  <p className="text-sm text-muted">No cast information for this title.</p>
                ) : (
                  <>
                    <div className="flex flex-wrap gap-2">
                      {shownCast.map((person, index) => (
                        <span key={`${person.name}-${index}`} className="rounded-md bg-raised px-2.5 py-1 text-sm">
                          {person.name}
                          {person.character && (
                            <span className="ml-1.5 text-xs text-muted">as {person.character}</span>
                          )}
                        </span>
                      ))}
                    </div>
                    {cast.length > 12 && (
                      <button type="button" onClick={() => setShowAllCast(!showAllCast)} className="link mt-5">
                        {showAllCast ? "Show less" : `Show all ${cast.length} cast`}
                      </button>
                    )}
                  </>
                )
              )}

              {tab === "Crew" && (
                !details || details.crew.length === 0 ? (
                  <p className="text-sm text-muted">No crew information for this title.</p>
                ) : (
                  <dl className="divide-y divide-line">
                    {details.crew.map((group) => (
                      <div key={group.job} className="grid grid-cols-[110px_1fr] gap-4 py-3 text-sm sm:grid-cols-[180px_1fr]">
                        <dt className="text-muted">{JOB_NAMES[group.job] || group.job}</dt>
                        <dd className="flex flex-wrap gap-2">
                          {group.names.map((name) => (
                            <span key={name} className="rounded-md bg-raised px-2.5 py-1">{name}</span>
                          ))}
                        </dd>
                      </div>
                    ))}
                  </dl>
                )
              )}

              {tab === "Details" && (
                <dl className="divide-y divide-line">
                  {runtime && (
                    <div className="grid grid-cols-[110px_1fr] gap-4 py-3 text-sm sm:grid-cols-[180px_1fr]">
                      <dt className="text-muted">Runtime</dt>
                      <dd>{runtime}</dd>
                    </div>
                  )}
                  {(details ? details.facts : []).map((fact) => (
                    <div key={fact.label} className="grid grid-cols-[110px_1fr] gap-4 py-3 text-sm sm:grid-cols-[180px_1fr]">
                      <dt className="text-muted">{fact.label}</dt>
                      <dd>{fact.label === "Release date" ? formatDate(fact.value) : fact.value}</dd>
                    </div>
                  ))}
                  {!details && !runtime && (
                    <p className="py-3 text-sm text-muted">No extra details for this title.</p>
                  )}
                </dl>
              )}

              {tab === "Genres" && (
                genres.length === 0 ? (
                  <p className="text-sm text-muted">No genres for this title.</p>
                ) : (
                  <div className="flex flex-wrap gap-2">
                    {genres.map((genre) => (
                      <Link
                        key={genre}
                        to={`/browse?genre=${encodeURIComponent(genre)}`}
                        className="rounded-full border border-line px-4 py-1.5 text-sm hover:border-lavender hover:text-lavender"
                      >
                        {genre}
                      </Link>
                    ))}
                  </div>
                )
              )}
            </div>
          </section>

          {/* ACTION PANEL: right under the poster and title on phones */}
          <aside className="order-3 col-span-2 lg:order-none lg:col-span-1 lg:mt-3">
            <div className="rounded-xl border border-line bg-surface p-5">
              <p className="text-xs text-muted">PelikuLog rating</p>
              <div className="mt-1 flex items-center justify-between gap-2">
                <StarRating value={title.avg_rating} />
                <span className="text-sm">
                  {title.avg_rating ? Number(title.avg_rating).toFixed(1) : "No ratings yet"}
                </span>
              </div>

              {details && details.tmdb_rating && (
                <>
                  <p className="mt-4 text-xs text-muted">TMDB rating from {details.tmdb_votes.toLocaleString()} votes</p>
                  <div className="mt-1 flex items-center justify-between gap-2">
                    {/* 10 stars as two rows of 5: stars 1 to 5 on top, 6 to 10 below */}
                    <div className="flex flex-col">
                      <StarRating value={Math.min(details.tmdb_rating, 5)} />
                      <StarRating value={Math.max(details.tmdb_rating - 5, 0)} />
                    </div>
                    <span className="text-sm"><strong>{details.tmdb_rating.toFixed(1)}</strong>/10</span>
                  </div>
                </>
              )}

              <div className="mt-4 flex gap-6 text-sm">
                <p><strong>{title.log_count}</strong> <span className="text-muted">logs</span></p>
                <p><strong>{title.review_count}</strong> <span className="text-muted">reviews</span></p>
                <p><strong>{likes.like_count}</strong> <span className="text-muted">likes</span></p>
              </div>

              <div className="mt-5 border-t border-line pt-5">
                {/* LOG, WATCHLIST AND LIKE: one row of icons that light up when they're on */}
                <div className="grid grid-cols-3 gap-2 text-xs">
                  <button
                    type="button"
                    onClick={() => requireLogin() && setShowLog(true)}
                    className={`flex flex-col items-center gap-1.5 rounded-lg py-3 transition-colors hover:bg-raised ${
                      logged ? "text-lavender" : "text-muted hover:text-snow"
                    }`}
                  >
                    <Icon name="eye" size={28} />
                    {logged ? "Edit log" : "Log"}
                  </button>

                  {/* A logged title can't go on the watchlist */}
                  <button
                    type="button"
                    onClick={onWatchlist ? removeFromWatchlist : addToWatchlist}
                    disabled={logged}
                    title={logged ? "Already in your diary" : undefined}
                    className={`flex flex-col items-center gap-1.5 rounded-lg py-3 transition-colors enabled:hover:bg-raised disabled:opacity-40 ${
                      onWatchlist ? "text-lavender" : "text-muted enabled:hover:text-snow"
                    }`}
                  >
                    <Icon name="clock" size={28} />
                    {onWatchlist ? "On watchlist" : "Watchlist"}
                  </button>

                  <button
                    type="button"
                    onClick={toggleLike}
                    className={`flex flex-col items-center gap-1.5 rounded-lg py-3 transition-colors hover:bg-raised ${
                      likes.liked ? "text-garnet-hover" : "text-muted hover:text-snow"
                    }`}
                  >
                    <Icon name="heart" size={28} filled={likes.liked} />
                    {likes.liked ? "Liked" : "Like"}
                  </button>
                </div>

                {logged && (
                  <p className="mt-4 flex items-center justify-center gap-2 text-sm text-muted">
                    In your diary: <StatusBadge status={entry.status} />
                  </p>
                )}
              </div>
            </div>
          </aside>
        </div>

        <TitleReviews
          titleId={title.id}
          logRating={entry && entry.rating}
          refreshKey={reviewsKey}
          released={released}
          onChange={() => Promise.all([loadTitle(), loadEntry()])}
        />
      </div>

      {showLog && (
        <LogModal
          titleId={title.id}
          titleName={title.title}
          entry={entry}
          onClose={() => setShowLog(false)}
          onSaved={handleLogSaved}
        />
      )}

      {toast && <Toast toast={toast} onClose={() => setToast(null)} />}
    </div>
  );
}
