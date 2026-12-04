import { Link } from "react-router-dom";
import Avatar from "./Avatar";
import { useAuth } from "../context/AuthContext";
import { timeAgo } from "../utils/format";

// The sentence for one activity, e.g. "rated Parasite 4.5 stars".
// viewer is the logged-in username, so comments on your reviews say "your review".
function describe(item, viewer) {
  const title = (
    <Link to={`/titles/${item.title_id}`} className="font-semibold hover:underline">{item.title}</Link>
  );
  const stars = item.rating ? ` ${Number(item.rating)} stars` : "";

  // "your" when it's yours, otherwise "Bea's" linked to their profile
  const owner = item.other_username === viewer ? "your" : (
    <Link to={`/u/${item.other_username}`} className="font-semibold hover:underline">
      {item.other_name || item.other_username}&apos;s
    </Link>
  );
  const list = (
    <Link to={`/lists/${item.list_id}`} className="font-semibold hover:underline">{item.list_name}</Link>
  );
  const other = (
    <Link to={`/u/${item.other_username}`} className="font-semibold hover:underline">
      {item.other_name || item.other_username}
    </Link>
  );

  if (item.kind === "favorite") return <>added {title} to their favorites</>;
  if (item.kind === "listcomment") return <>commented on {owner} list {list}</>;
  if (item.kind === "listlike") return <>liked {owner} list {list}</>;
  if (item.kind === "reviewlike") return <>liked {owner} review of {title}</>;
  if (item.kind === "followback") return <>followed {other} back</>;
  if (item.kind === "joined") return <>joined PelikuLog</>;

  if (item.kind === "review") return <>reviewed {title}{stars}</>;
  if (item.kind === "like") return <>liked {title}</>;

  if (item.kind === "comment") {
    const author = item.other_username === viewer ? "your" : (
      <Link to={`/u/${item.other_username}`} className="font-semibold hover:underline">
        {item.other_name || item.other_username}&apos;s
      </Link>
    );
    return <>commented on {author} review of {title}</>;
  }

  if (item.kind === "list") {
    return (
      <>
        made the list{" "}
        <Link to={`/lists/${item.list_id}`} className="font-semibold hover:underline">{item.list_name}</Link>
      </>
    );
  }

  if (item.kind === "follow") {
    return (
      <>
        followed{" "}
        <Link to={`/u/${item.other_username}`} className="font-semibold hover:underline">
          {item.other_name || item.other_username}
        </Link>
      </>
    );
  }

  if (item.status === "plan") return <>added {title} to their watchlist</>;
  if (item.status === "watching") return <>is watching {title}</>;
  return item.rating ? <>rated {title}{stars}</> : <>watched {title}</>;
}

// A list of activities, newest first
export default function ActivityList({ items, empty }) {
  const { user } = useAuth();
  if (items.length === 0) {
    return <p className="text-sm text-muted">{empty}</p>;
  }

  return (
    <div>
      {items.map((item) => (
        <article
          key={`${item.kind}-${item.id}-${item.username}`}
          className="flex items-center gap-3 border-b border-line py-4"
        >
          <Avatar
            name={item.display_name || item.username}
            src={user && item.username === user.username ? user.avatar_url : item.avatar_url}
          />

          <div className="flex-1 text-sm">
            <p>
              <Link to={`/u/${item.username}`} className="font-semibold hover:underline">
                {user && item.username === user.username ? user.display_name || user.username : item.display_name || item.username}
              </Link>{" "}
              {describe(item, user && user.username)}
            </p>
            <p className="text-xs text-muted">{timeAgo(item.created_at)}</p>
          </div>

          {item.poster_url && <img src={item.poster_url} alt="" className="h-14 w-10 rounded object-cover" />}
        </article>
      ))}
    </div>
  );
}
