import { Link } from "react-router-dom";
import Avatar from "./Avatar";
import Icon from "./Icon";
import { plural } from "./MemberCard";

// One member on Community: picture, name, counts, then logs, lists and likes, and a + to follow
export default function MemberRow({ member, onFollow }) {
  const name = member.display_name || member.username;

  return (
    <li className="flex items-center gap-3 border-b border-line py-4 sm:gap-4">
      <Link to={`/u/${member.username}`} aria-label={name}>
        <Avatar name={name} src={member.avatar_url} size="h-12 w-12 text-lg" />
      </Link>

      <div className="min-w-0 flex-1">
        <Link to={`/u/${member.username}`} className="block truncate font-semibold hover:underline">
          {name}
        </Link>
        <p className="mt-0.5 text-[12px] text-muted">
          {plural(member.films, "film")} · {member.series} series · {plural(member.reviews, "review")}
        </p>
      </div>

      <div className="flex items-center gap-3 text-[12px] text-muted sm:gap-5 sm:text-[12.5px]">
        <span title="Logs" className="flex items-center gap-1.5">
          <Icon name="eye" size={15} /> {member.logs}
        </span>
        <span title="Lists" className="flex items-center gap-1.5">
          <Icon name="list" size={15} /> {member.lists}
        </span>
        <span title="Likes" className="flex items-center gap-1.5">
          <Icon name="heart" size={15} /> {member.likes}
        </span>
      </div>

      {onFollow && (
        <button
          type="button"
          onClick={() => onFollow(member)}
          aria-label={member.is_following ? `Unfollow ${name}` : `Follow ${name}`}
          title={member.is_following ? "Following" : "Follow"}
          className={`flex h-8 w-8 shrink-0 items-center justify-center rounded-full border transition-colors ${
            member.is_following
              ? "border-completed bg-completed text-white"
              : "border-line text-muted hover:border-garnet hover:text-snow"
          }`}
        >
          <Icon name={member.is_following ? "check" : "plus"} size={15} strokeWidth={3} />
        </button>
      )}
    </li>
  );
}
