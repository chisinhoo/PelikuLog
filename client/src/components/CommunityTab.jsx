import { useEffect, useState } from "react";
import { Link, useNavigate, useSearchParams } from "react-router-dom";
import api, { errorMessage } from "../services/api";
import { useAuth } from "../context/AuthContext";
import Avatar from "./Avatar";
import Tabs from "./Tabs";
import Toast from "./Toast";
import LoadMore from "./LoadMore";

// The Community tab of a profile: who the person follows and who follows them.
// The picked list is in the address (?show=followers), so the profile counts can link to it.
export default function CommunityTab({ username, profile, onChange }) {
  const { user } = useAuth();
  const navigate = useNavigate();
  const [searchParams, setSearchParams] = useSearchParams();
  const show = searchParams.get("show") === "followers" ? "followers" : "following";

  const [people, setPeople] = useState(null);
  const [toast, setToast] = useState(null);
  const [limit, setLimit] = useState(30); // people shown before "Load more"

  async function loadPeople() {
    const response = await api.get(`/users/${username}/follows`, { params: { show } });
    setPeople(response.data);
  }

  useEffect(() => {
    setPeople(null);
    setLimit(30);
    loadPeople().catch(console.error);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [username, show]);

  async function toggleFollow(person) {
    if (!user) {
      navigate("/login");
      return;
    }

    try {
      await api.post(`/users/${person.username}/follow`);
      await Promise.all([loadPeople(), onChange()]);
    } catch (err) {
      setToast({ text: errorMessage(err, "Unable to follow."), error: true });
    }
  }

  return (
    <div>
      <div className="mb-4">
        <Tabs
          value={show}
          onChange={(value) => setSearchParams({ show: value }, { state: { keepScroll: true } })}
          tabs={[
            { value: "following", label: "Following", count: profile.following },
            { value: "followers", label: "Followers", count: profile.followers }
          ]}
        />
      </div>

      {!people ? (
        <p className="text-sm text-muted">Loading...</p>
      ) : people.length === 0 ? (
        <p className="text-sm text-muted">
          {show === "followers" ? "No followers yet." : "Not following anyone yet."}
        </p>
      ) : (
        <ul>
          {people.slice(0, limit).map((person) => (
            <li key={person.id} className="flex items-center gap-4 border-b border-line py-4">
              <Avatar name={person.display_name || person.username} src={person.avatar_url} size="h-12 w-12 text-lg" />

              <div className="min-w-0 flex-1">
                <Link to={`/u/${person.username}`} className="font-semibold hover:underline">
                  {person.display_name || person.username}
                </Link>
                <p className="text-sm text-muted">@{person.username}</p>
              </div>

              {/* No Follow button for yourself */}
              {(!user || user.id !== person.id) && (
                <button
                  type="button"
                  onClick={() => toggleFollow(person)}
                  className={person.is_following ? "btn-secondary" : "btn-primary"}
                >
                  {person.is_following ? "Following" : "Follow"}
                </button>
              )}
            </li>
          ))}
        </ul>
      )}

      {people && people.length > limit && <LoadMore onClick={() => setLimit(limit + 30)} />}

      {toast && <Toast toast={toast} onClose={() => setToast(null)} />}
    </div>
  );
}
