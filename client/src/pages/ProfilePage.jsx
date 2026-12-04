import { useEffect, useRef, useState } from "react";
import { Link, useLocation, useNavigate, useParams } from "react-router-dom";
import api, { errorMessage } from "../services/api";
import { useAuth } from "../context/AuthContext";
import Avatar from "../components/Avatar";
import Icon from "../components/Icon";
import Favorites from "../components/Favorites";
import ProfileTitles from "../components/ProfileTitles";
import DiaryTab from "../components/DiaryTab";
import WatchlistTab from "../components/WatchlistTab";
import LikesTab from "../components/LikesTab";
import ActivityTab from "../components/ActivityTab";
import CommunityTab from "../components/CommunityTab";
import ReviewItem from "../components/ReviewItem";
import LoadMore from "../components/LoadMore";
import ListsTab from "../components/ListsTab";
import EditProfileModal from "../components/EditProfileModal";
import { useOnChange } from "../utils/events";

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
  { key: "network", label: "Network" }
];

// /profile shows my own profile, /u/:username shows anyone's
export default function ProfilePage() {
  const params = useParams();
  const { user, setUser } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const tabsRef = useRef(null);
  const username = params.username || user?.username;

  // The start of every tab's address: /profile for me, /u/name for anyone
  const base = params.username ? `/u/${params.username}` : "/profile";
  const tab = TABS.some((item) => item.key === params.tab) ? params.tab : TABS[0].key;

  const [profile, setProfile] = useState(null);
  const loaded = Boolean(profile);

  // A tab (or account menu link) was clicked: bring the tabs to the top of the screen
  useEffect(() => {
    if (loaded && location.state && location.state.focusTabs && tabsRef.current) {
      tabsRef.current.scrollIntoView({ behavior: "smooth", block: "start" });
    }
  }, [location.key, loaded, location.state]);

  const [reviews, setReviews] = useState([]);
  const [reviewLimit, setReviewLimit] = useState(10); // reviews shown before "Load more"
  const [showEdit, setShowEdit] = useState(false);
  const [error, setError] = useState("");
  const [viewingPicture, setViewingPicture] = useState(false);

  // Esc closes the full-size picture
  useEffect(() => {
    if (!viewingPicture) return undefined;
    const close = (event) => event.key === "Escape" && setViewingPicture(false);
    window.addEventListener("keydown", close);
    return () => window.removeEventListener("keydown", close);
  }, [viewingPicture]);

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
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [username]);

  // A log or like saved anywhere updates the Films and Series counts
  useOnChange(loadProfile);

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
    setProfile({ ...profile, username: data.username, display_name: data.display_name, bio: data.bio, avatar_url: data.avatar_url });
    setUser({ ...user, username: data.username, display_name: data.display_name, avatar_url: data.avatar_url });

    // On /u/old-name, move to the new address
    if (params.username && params.username !== data.username) {
      navigate(`/u/${data.username}`, { replace: true });
    }
  }

  if (error) return <p className="page text-danger">{error}</p>;
  if (!profile) return <p className="page text-muted">Loading...</p>;

  return (
    <div className="page">
      {/* HEADER: picture, name, bio and button on the left; counts on the right */}
      <div className="flex flex-col items-start gap-6 md:flex-row md:items-center md:justify-between md:gap-10">
        <div className="flex items-center gap-4 sm:gap-6">
          {profile.avatar_url ? (
            <button
              type="button"
              onClick={() => setViewingPicture(true)}
              aria-label="See the whole picture"
              className="shrink-0 rounded-full transition-opacity hover:opacity-90"
            >
              <Avatar
                name={profile.display_name || profile.username}
                src={profile.avatar_url}
                size="h-20 w-20 text-3xl sm:h-28 sm:w-28 sm:text-5xl md:h-36 md:w-36 md:text-6xl"
              />
            </button>
          ) : (
            <Avatar
              name={profile.display_name || profile.username}
              src={profile.avatar_url}
              size="h-20 w-20 text-3xl sm:h-28 sm:w-28 sm:text-5xl md:h-36 md:w-36 md:text-6xl"
            />
          )}
          <div className="min-w-0">
            <div className="flex flex-wrap items-center gap-x-4 gap-y-2">
              <h1 className="heading">{profile.display_name || profile.username}</h1>
              {!profile.is_me && (
                <button
                  type="button"
                  onClick={handleFollow}
                  className={`${profile.is_following ? "btn-secondary" : "btn-primary"} py-1 text-sm`}
                >
                  {profile.is_following ? "Following" : "Follow"}
                </button>
              )}
            </div>
            <p className="text-sm text-muted">@{profile.username}</p>
            {profile.bio && <p className="mt-2 max-w-md text-sm">{profile.bio}</p>}
          </div>
        </div>

        {/* Edit profile above the counts. Each count opens its tab. */}
        <div className="flex w-full flex-col items-start gap-5 md:w-auto md:items-end">
          {profile.is_me && (
            <button type="button" onClick={() => setShowEdit(true)} className="btn-secondary">
              Edit profile
            </button>
          )}

          <div className="flex w-full divide-x divide-line md:w-auto">
            {[
              { label: "Films", value: profile.films, to: `${base}/films` },
              { label: "Series", value: profile.series, to: `${base}/series` },
              { label: "Following", value: profile.following, to: `${base}/network?show=following` },
              { label: "Followers", value: profile.followers, to: `${base}/network?show=followers` }
            ].map((stat) => (
              <Link
                key={stat.label}
                to={stat.to}
                state={{ keepScroll: true }}
                className="group flex-1 px-2 text-center first:pl-0 last:pr-0 sm:px-6 md:flex-none"
              >
                <p className="font-display text-2xl font-semibold group-hover:text-lavender sm:text-3xl">
                  {Number(stat.value).toLocaleString()}
                </p>
                <p className="text-xs uppercase tracking-wide text-muted">{stat.label}</p>
              </Link>
            ))}
          </div>
        </div>
      </div>

      {/* FAVORITES: the top 5 the person picked */}
      <Favorites favorites={profile.favorites} isMe={profile.is_me} onChange={loadProfile} />

      {/* TABS */}
      <div
        ref={tabsRef}
        className="no-scrollbar mt-10 flex scroll-mt-20 gap-6 overflow-x-auto whitespace-nowrap border-b border-line text-sm md:mt-12 md:justify-center md:gap-10"
      >
        {TABS.map((item) => (
          <Link
            key={item.key}
            to={`${base}/${item.key}`}
            state={{ keepScroll: true, focusTabs: true }}
            className={`-mb-px border-b-2 pb-2 ${
              tab === item.key ? "border-garnet text-snow" : "border-transparent text-muted hover:text-snow"
            }`}
          >
            {item.label}
          </Link>
        ))}
      </div>

      {/* At least most of a screen tall, so the footer doesn't jump while a tab loads */}
      <div className="mt-6 min-h-[70vh]">
        {tab === "activity" && <ActivityTab username={username} isMe={profile.is_me} />}
        {tab === "diary" && <DiaryTab username={username} isMe={profile.is_me} />}

        {tab === "films" && <ProfileTitles username={username} type="film" />}
        {tab === "series" && <ProfileTitles username={username} type="series" />}
        {tab === "likes" && <LikesTab username={username} />}

        {tab === "watchlist" && <WatchlistTab username={username} />}

        {tab === "reviews" &&
          (reviews.length ? (
            <>
              {reviews.slice(0, reviewLimit).map((review) => <ReviewItem key={review.id} review={review} showTitle />)}
              {reviews.length > reviewLimit && <LoadMore onClick={() => setReviewLimit(reviewLimit + 10)} />}
            </>
          ) : (
            <p className="text-sm text-muted">No reviews yet.</p>
          ))}

        {tab === "lists" && <ListsTab username={username} isMe={profile.is_me} />}

        {tab === "network" && <CommunityTab username={username} profile={profile} onChange={loadProfile} />}
      </div>

      {showEdit && (
        <EditProfileModal
          profile={profile}
          onClose={() => setShowEdit(false)}
          onSaved={handleProfileSaved}
        />
      )}

      {/* THE WHOLE PICTURE: click outside, Esc or × to close */}
      {viewingPicture && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/85 p-6"
          onClick={() => setViewingPicture(false)}
        >
          <button
            type="button"
            onClick={() => setViewingPicture(false)}
            aria-label="Close"
            className="absolute right-4 top-4 rounded-full bg-black/60 p-2 text-snow hover:bg-black"
          >
            <Icon name="x" size={20} />
          </button>
          <img
            src={profile.avatar_url.replace(/=s\d+(-c)?$/, "=s800-c")}
            alt={profile.display_name || profile.username}
            referrerPolicy="no-referrer"
            onClick={(e) => e.stopPropagation()}
            className="max-h-[80vh] w-auto max-w-full rounded-2xl shadow-2xl"
          />
        </div>
      )}
    </div>
  );
}
