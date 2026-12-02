import { useEffect, useState } from "react";
import { Link, useNavigate, useParams } from "react-router-dom";
import api, { errorMessage } from "../services/api";
import { useAuth } from "../context/AuthContext";
import Avatar from "../components/Avatar";
import Favorites from "../components/Favorites";
import ProfileTitles from "../components/ProfileTitles";
import DiaryTab from "../components/DiaryTab";
import WatchlistTab from "../components/WatchlistTab";
import LikesTab from "../components/LikesTab";
import ActivityTab from "../components/ActivityTab";
import CommunityTab from "../components/CommunityTab";
import ReviewItem from "../components/ReviewItem";
import ListRow from "../components/ListRow";
import EditProfileModal from "../components/EditProfileModal";

// The profile tabs, in order. Each tab has its own address (for example /profile/reviews),
// so the browser's Back button returns to the tab you were on.
const TABS = [
  { key: "activity", label: "Activity" },
  { key: "diary", label: "Diary" },
  { key: "films", label: "Films" },
  { key: "series", label: "Series" },
  { key: "likes", label: "Likes" },
  { key: "reviews", label: "Reviews" },
  { key: "watchlist", label: "Watchlist" },
  { key: "lists", label: "Lists" },
  { key: "community", label: "Community" }
];

// /profile shows my own profile, /u/:username shows anyone's
export default function ProfilePage() {
  const params = useParams();
  const { user, setUser } = useAuth();
  const navigate = useNavigate();
  const username = params.username || user?.username;

  // The start of every tab's address: /profile for me, /u/name for anyone
  const base = params.username ? `/u/${params.username}` : "/profile";
  const tab = TABS.some((item) => item.key === params.tab) ? params.tab : TABS[0].key;

  const [profile, setProfile] = useState(null);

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

    loadProfile();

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

      {/* FAVORITES: the top 5 the person picked */}
      <Favorites favorites={profile.favorites} isMe={profile.is_me} onChange={loadProfile} />

      {/* TABS */}
      <div className="mt-10 flex gap-6 border-b border-line text-sm">
        {TABS.map((item) => (
          <Link
            key={item.key}
            to={`${base}/${item.key}`}
            state={{ keepScroll: true }}
            className={`-mb-px border-b-2 pb-2 ${
              tab === item.key ? "border-garnet text-snow" : "border-transparent text-muted hover:text-snow"
            }`}
          >
            {item.label}
          </Link>
        ))}
      </div>

      <div className="mt-6">
        {tab === "activity" && <ActivityTab username={username} isMe={profile.is_me} />}
        {tab === "diary" && <DiaryTab username={username} isMe={profile.is_me} />}

        {tab === "films" && <ProfileTitles username={username} type="film" />}
        {tab === "series" && <ProfileTitles username={username} type="series" />}
        {tab === "likes" && <LikesTab username={username} />}

        {tab === "watchlist" && <WatchlistTab username={username} />}

        {tab === "reviews" &&
          (reviews.length
            ? reviews.map((review) => <ReviewItem key={review.id} review={review} showTitle />)
            : <p className="text-sm text-muted">No reviews yet.</p>)}

        {tab === "lists" &&
          (lists.length
            ? lists.map((list) => <ListRow key={list.id} list={list} />)
            : <p className="text-sm text-muted">No lists yet.</p>)}

        {tab === "community" && <CommunityTab username={username} profile={profile} onChange={loadProfile} />}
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
