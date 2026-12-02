import { useEffect, useState } from "react";
import { useSearchParams } from "react-router-dom";
import api from "../services/api";
import ActivityList from "./ActivityList";
import ListInvites from "./ListInvites";

// The Activity tab of a profile: what the person did lately.
// On your own profile, "Following" shows what the people you follow did.
export default function ActivityTab({ username, isMe }) {
  const [searchParams, setSearchParams] = useSearchParams();
  const showFollowing = isMe && searchParams.get("show") === "following";
  const [items, setItems] = useState(null);

  useEffect(() => {
    setItems(null);
    api.get(showFollowing ? "/feed" : `/users/${username}/activity`)
      .then((response) => setItems(response.data))
      .catch(console.error);
  }, [username, showFollowing]);

  return (
    <div>
      {isMe && (
        <div className="mb-4 inline-flex rounded-full border border-line p-0.5 text-sm">
          {[["", "You"], ["following", "Following"]].map(([value, label]) => (
            <button
              key={label}
              type="button"
              onClick={() => setSearchParams(value ? { show: value } : {}, { state: { keepScroll: true } })}
              className={`rounded-full px-4 py-1 ${
                (value === "following") === showFollowing ? "bg-garnet text-white" : "text-muted hover:text-snow"
              }`}
            >
              {label}
            </button>
          ))}
        </div>
      )}

      {isMe && !showFollowing && <ListInvites />}

      {!items ? (
        <p className="text-sm text-muted">Loading...</p>
      ) : (
        <ActivityList
          items={items}
          empty={showFollowing ? "Follow people to see what they watch." : "Nothing here yet."}
        />
      )}
    </div>
  );
}
