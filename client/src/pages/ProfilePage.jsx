import { useEffect, useState } from "react";
import { useNavigate, useParams } from "react-router-dom";
import api, { errorMessage } from "../services/api";
import { useAuth } from "../context/AuthContext";
import Avatar from "../components/Avatar";
import PosterCard from "../components/PosterCard";
import DiaryTable from "../components/DiaryTable";
import ReviewItem from "../components/ReviewItem";
import ListRow from "../components/ListRow";
import EditProfileModal from "../components/EditProfileModal";

const TABS = ["Diary", "Reviews", "Lists", "Watchlist"];

// /profile shows my own profile, /u/:username shows anyone's
export default function ProfilePage() {
  const params = useParams();
  const { user, setUser } = useAuth();
  const navigate = useNavigate();
  const username = params.username || user?.username;

  const [profile, setProfile] = useState(null);
  const [tab, setTab] = useState("Diary");
  const [diary, setDiary] = useState([]);
  const [reviews, setReviews] = useState([]);
  const [lists, setLists] = useState([]);
  const [showEdit, setShowEdit] = useState(false);
  const [error, setError] = useState("");

  async function loadProfile() {
    try {
      const response = await api.get(`/users/${username}`);
      setProfile(response.data);
    } catch (err) {
      setError(errorMessage(err, "Unable to load this profile."));
    }
  }

  useEffect(() => {
    if (!username) return;

    setTab("Diary");
    loadProfile();
    api.get(`/users/${username}/diary`).then((r) => setDiary(r.data)).catch(console.error);
    api.get(`/users/${username}/reviews`).then((r) => setReviews(r.data)).catch(console.error);
    api.get("/lists", { params: { user: username } }).then((r) => setLists(r.data)).catch(console.error);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [username]);

  async function handleFollow() {
    if (!user) {
      navigate("/login");
      return;
    }

    try {
      await api.post(`/users/${username}/follow`);
      await loadProfile();
    } catch (err) {
      setError(errorMessage(err, "Unable to follow."));
    }
  }

  function handleProfileSaved(data) {
    setShowEdit(false);
    setProfile({ ...profile, display_name: data.display_name, bio: data.bio, avatar_url: data.avatar_url });
    setUser({ ...user, display_name: data.display_name, avatar_url: data.avatar_url });
  }

  if (error) return <p className="page text-danger">{error}</p>;
  if (!profile) return <p className="page text-muted">Loading...</p>;

  const watched = diary.filter((entry) => entry.status !== "plan");
  const watchlist = diary.filter((entry) => entry.status === "plan");

  return (
    <div className="page">
      {/* HEADER */}
      <div className="flex items-start justify-between">
        <div className="flex items-center gap-5">
          <Avatar name={profile.display_name || profile.username} src={profile.avatar_url} size="h-20 w-20 text-3xl" />
          <div>
            <h1 className="heading">{profile.display_name || profile.username}</h1>
            <p className="text-sm text-muted">@{profile.username}</p>
            {profile.bio && <p className="mt-2 text-sm">{profile.bio}</p>}
            <p className="mt-1 text-xs text-muted">
              {profile.films} films, {profile.followers} followers, {profile.following} following
            </p>
          </div>
        </div>

        {profile.is_me ? (
          <button type="button" onClick={() => setShowEdit(true)} className="btn-secondary">
            Edit profile
          </button>
        ) : (
          <button
            type="button"
            onClick={handleFollow}
            className={profile.is_following ? "btn-secondary" : "btn-primary"}
          >
            {profile.is_following ? "Following" : "Follow"}
          </button>
        )}
      </div>

      {/* FAVORITES */}
      {profile.favorites.length > 0 && (
        <section className="mt-10">
          <h2 className="section-title mb-4">Favorites</h2>
          <div className="grid grid-cols-6 gap-6">
            {profile.favorites.map((title) => (
              <PosterCard key={title.id} title={title} />
            ))}
          </div>
        </section>
      )}

      {/* TABS */}
      <div className="mt-10 flex gap-6 border-b border-line text-sm">
        {TABS.map((name) => (
          <button
            key={name}
            type="button"
            onClick={() => setTab(name)}
            className={`-mb-px border-b-2 pb-2 ${
              tab === name ? "border-garnet text-snow" : "border-transparent text-muted hover:text-snow"
            }`}
          >
            {name}
          </button>
        ))}
      </div>

      <div className="mt-6">
        {tab === "Diary" &&
          (watched.length ? <DiaryTable entries={watched} /> : <p className="text-sm text-muted">Nothing logged yet.</p>)}

        {tab === "Watchlist" &&
          (watchlist.length ? <DiaryTable entries={watchlist} /> : <p className="text-sm text-muted">The watchlist is empty.</p>)}

        {tab === "Reviews" &&
          (reviews.length
            ? reviews.map((review) => <ReviewItem key={review.id} review={review} showTitle />)
            : <p className="text-sm text-muted">No reviews yet.</p>)}

        {tab === "Lists" &&
          (lists.length
            ? lists.map((list) => <ListRow key={list.id} list={list} />)
            : <p className="text-sm text-muted">No lists yet.</p>)}
      </div>

      {showEdit && (
        <EditProfileModal
          profile={profile}
          onClose={() => setShowEdit(false)}
          onSaved={handleProfileSaved}
        />
      )}
    </div>
  );
}
