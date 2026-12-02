import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import api from "../services/api";
import Avatar from "../components/Avatar";
import { timeAgo } from "../utils/format";

// Builds the sentence for one activity, e.g. "rated Parasite 5 stars"
function describe(item) {
  const title = <Link to={`/titles/${item.title_id}`} className="font-semibold hover:underline">{item.title}</Link>;
  const stars = item.rating ? ` ${Number(item.rating)} stars` : "";

  if (item.kind === "review") return <>reviewed {title}{stars}</>;

  if (item.kind === "list") {
    return (
      <>
        added {title} to{" "}
        <Link to={`/lists/${item.list_id}`} className="font-semibold hover:underline">{item.list_name}</Link>
      </>
    );
  }

  if (item.status === "plan") return <>wants to watch {title}</>;
  if (item.status === "watching") return <>is watching {title}</>;
  if (item.status === "dropped") return <>dropped {title}</>;
  return item.rating ? <>rated {title}{stars}</> : <>watched {title}</>;
}

export default function FeedPage() {
  const [activity, setActivity] = useState([]);
  const [people, setPeople] = useState([]);
  const [loading, setLoading] = useState(true);

  async function loadFeed() {
    const [feedResponse, peopleResponse] = await Promise.all([
      api.get("/feed"),
      api.get("/users/suggestions")
    ]);
    setActivity(feedResponse.data);
    setPeople(peopleResponse.data);
  }

  useEffect(() => {
    loadFeed().catch(console.error).finally(() => setLoading(false));
  }, []);

  async function toggleFollow(username) {
    await api.post(`/users/${username}/follow`);
    await loadFeed();
  }

  return (
    <div className="page grid grid-cols-[1fr_300px] gap-12">
      <section>
        <h1 className="heading border-b border-line pb-4">Activity feed</h1>

        {loading ? (
          <p className="mt-6 text-muted">Loading...</p>
        ) : activity.length === 0 ? (
          <p className="mt-6 text-sm text-muted">Follow people to see what they watch.</p>
        ) : (
          activity.map((item) => (
            <article key={`${item.kind}-${item.id}`} className="flex items-center gap-3 border-b border-line py-4">
              <Avatar name={item.display_name || item.username} src={item.avatar_url} />
              <div className="flex-1 text-sm">
                <p>
                  <Link to={`/u/${item.username}`} className="font-semibold hover:underline">
                    {item.display_name || item.username}
                  </Link>{" "}
                  {describe(item)}
                </p>
                <p className="text-xs text-muted">{timeAgo(item.created_at)}</p>
              </div>
              <img src={item.poster_url} alt="" className="h-14 w-10 rounded object-cover" />
            </article>
          ))
        )}
      </section>

      <aside>
        <h2 className="font-display text-xl font-semibold">People to follow</h2>
        <ul className="mt-3">
          {people.map((person) => (
            <li key={person.id} className="flex items-center gap-3 border-b border-line py-2 text-sm">
              <Avatar name={person.display_name || person.username} src={person.avatar_url} size="h-6 w-6 text-xs" />
              <Link to={`/u/${person.username}`} className="flex-1 hover:underline">
                {person.display_name || person.username}
              </Link>
              <button
                type="button"
                onClick={() => toggleFollow(person.username)}
                className={person.is_following ? "text-xs text-muted" : "text-xs font-semibold"}
              >
                {person.is_following ? "Following" : "Follow"}
              </button>
            </li>
          ))}
        </ul>
      </aside>
    </div>
  );
}
