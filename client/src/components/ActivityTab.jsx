import { useEffect, useState } from "react";
import { useSearchParams } from "react-router-dom";
import api from "../services/api";
import ActivityList from "./ActivityList";
import ListInvites from "./ListInvites";
import LoadMore from "./LoadMore";

// The Activity tab of a profile: what the person did lately, 20 at a time.
// On your own profile, "Following" shows what the people you follow did.
export default function ActivityTab({ username, isMe }) {
  const [searchParams, setSearchParams] = useSearchParams();
  const showFollowing = isMe && searchParams.get("show") === "following";
  const [items, setItems] = useState(null);
  const [page, setPage] = useState(1);
  const [hasMore, setHasMore] = useState(false);
  const [loadingMore, setLoadingMore] = useState(false);

  // Loads one page. Page 1 starts the list over; later pages are added to the end.
  async function loadPage(number) {
    const response = await api.get(showFollowing ? "/feed" : `/users/${username}/activity`, {
      params: { page: number }
    });

    setItems((previous) => (number === 1 ? response.data.items : [...previous, ...response.data.items]));
    setHasMore(response.data.has_more);
    setPage(number);
  }

  useEffect(() => {
    setItems(null);
    loadPage(1).catch(console.error);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [username, showFollowing]);

  async function loadMore() {
    try {
      setLoadingMore(true);
      await loadPage(page + 1);
    } catch (err) {
      console.error(err);
    } finally {
      setLoadingMore(false);
    }
  }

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
        <>
          <ActivityList
            items={items}
            empty={showFollowing ? "Follow people to see what they watch." : "Nothing here yet."}
          />
          {hasMore && <LoadMore onClick={loadMore} loading={loadingMore} />}
        </>
      )}
    </div>
  );
}
