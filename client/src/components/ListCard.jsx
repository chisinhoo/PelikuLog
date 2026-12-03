import { Link } from "react-router-dom";
import Avatar from "./Avatar";
import Icon from "./Icon";

// One list as a card: 5 posters of the same size, each one stacked behind the one before,
// then the name, the owner and the counts.
// Lists with fewer than 5 titles get empty spots so every stack is the same size.
export default function ListCard({ list }) {
  const owner = list.display_name || list.username;
  const posters = [...list.posters, null, null, null, null, null].slice(0, 5);

  return (
    <article className="flex flex-col gap-4 rounded-xl border border-line bg-surface/60 p-4 transition-colors hover:border-lavender/50 sm:flex-row sm:gap-6 sm:p-5">
      <Link to={`/lists/${list.id}`} aria-label={list.name} className="flex shrink-0 items-end">
        {posters.map((poster, index) => {
          const size = index === 0 ? "h-44 w-[117px]" : "-ml-20 h-44 w-[117px]";

          return poster ? (
            <img
              key={index}
              src={poster}
              alt=""
              style={{ zIndex: 5 - index }}
              className={`${size} rounded-md object-cover shadow-2xl ring-1 ring-black/60`}
            />
          ) : (
            <div key={index} style={{ zIndex: 5 - index }} className={`${size} rounded-md bg-raised ring-1 ring-black/60`} />
          );
        })}
      </Link>

      <div className="flex min-w-0 flex-1 flex-col">
        <Link to={`/lists/${list.id}`} className="break-words font-display text-xl font-semibold leading-tight hover:text-lavender sm:text-2xl">
          {list.name}
        </Link>
        {!list.is_public && <span className="mt-1 text-xs text-muted">Private</span>}

        {list.owner_role === "admin" ? (
          <p className="mt-3 flex items-center gap-2 text-sm">
            <Avatar name="PelikuLog" src={list.avatar_url} size="h-6 w-6 text-xs" />
            PelikuLog
          </p>
        ) : (
          <Link to={`/u/${list.username}`} className="mt-3 flex items-center gap-2 text-sm hover:underline">
            <Avatar name={owner} src={list.avatar_url} size="h-6 w-6 text-xs" />
            {owner}
          </Link>
        )}

        <div className="mt-auto flex items-center gap-5 pt-4 text-sm text-muted">
          <span>{list.item_count} {Number(list.item_count) === 1 ? "title" : "titles"}</span>
          <span className="flex items-center gap-1.5">
            <Icon name="heart" size={14} /> {list.like_count}
          </span>
          <span className="flex items-center gap-1.5">
            <Icon name="comment" size={14} /> {list.comment_count}
          </span>
        </div>
      </div>
    </article>
  );
}
