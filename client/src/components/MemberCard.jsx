import { useState } from "react";
import { Link } from "react-router-dom";
import Avatar from "./Avatar";
import Icon from "./Icon";

// "1 film", "2 films"
export function plural(count, word) {
  return `${count} ${count === 1 ? word : `${word}s`}`;
}

// A featured member on Community. onFollow is left out when the viewer can't follow (the admin).
export default function MemberCard({ member, onFollow }) {
  const [kind, setKind] = useState("film"); // "film" or "series"
  const name = member.display_name || member.username;
  const slots = member.favorites[kind];

  return (
    <article className="flex flex-col items-center rounded-xl border border-line bg-surface p-5 text-center">
      <div className="relative">
        <Link to={`/u/${member.username}`} aria-label={name}>
          <Avatar name={name} src={member.avatar_url} size="h-24 w-24 text-3xl" />
        </Link>
        {member.is_me && (
          <span className="absolute bottom-0 right-0 rounded-full border-2 border-surface bg-gold px-2 py-0.5 text-[11px] font-bold text-night">
            You
          </span>
        )}
        {onFollow && !member.is_me && (
          <button
            type="button"
            onClick={() => onFollow(member)}
            aria-label={member.is_following ? `Unfollow ${name}` : `Follow ${name}`}
            title={member.is_following ? "Following" : "Follow"}
            className={`absolute bottom-0 right-0 flex h-8 w-8 items-center justify-center rounded-full border-2 border-surface text-snow transition-colors ${
              member.is_following ? "bg-completed" : "bg-garnet hover:bg-garnet-hover"
            }`}
          >
            <Icon name={member.is_following ? "check" : "plus"} size={15} strokeWidth={3} />
          </button>
        )}
      </div>

      <Link to={`/u/${member.username}`} className="mt-3 max-w-full truncate font-semibold hover:underline">
        {name}
      </Link>
      <p className="mt-0.5 text-[12px] text-muted">
        {plural(member.films, "film")} · {member.series} series · {plural(member.reviews, "review")}
      </p>

      <div className="mt-4 flex rounded-full border border-line p-0.5 text-[11px]">
        {[["film", "Films"], ["series", "Series"]].map(([value, label]) => (
          <button
            key={value}
            type="button"
            onClick={() => setKind(value)}
            className={`rounded-full px-3 py-0.5 ${kind === value ? "bg-garnet text-white" : "text-muted hover:text-snow"}`}
          >
            {label}
          </button>
        ))}
      </div>

      <div className="mt-4 grid w-full grid-cols-5 gap-2 sm:gap-3">
        {slots.map((title, index) =>
          title ? (
            <Link
              key={title.id}
              to={`/titles/${title.id}`}
              title={title.year ? `${title.title} (${title.year})` : title.title}
            >
              <img
                src={title.poster_url}
                alt={title.title}
                className="aspect-[2/3] w-full rounded object-cover ring-1 ring-white/5 transition-transform hover:-translate-y-0.5"
              />
            </Link>
          ) : (
            <div key={`empty-${index}`} className="aspect-[2/3] rounded border border-line bg-night" />
          )
        )}
      </div>
    </article>
  );
}
