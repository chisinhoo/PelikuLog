import { useState } from "react";
import { Link } from "react-router-dom";
import Avatar from "./Avatar";
import { useAuth } from "../context/AuthContext";
import StarRating from "./StarRating";
import ReviewActions from "./ReviewActions";
import { timeAgo } from "../utils/format";

// One review. With showTitle (home page and profiles) it also shows
// a small poster and the title in bold with its year.
export default function ReviewItem({ review, showTitle = false }) {
  const { user } = useAuth();
  const mine = user && user.id === review.user_id;
  const picture = mine ? user.avatar_url : review.avatar_url;
  const [showSpoiler, setShowSpoiler] = useState(false);
  const hasSpoilers = Boolean(review.has_spoilers);
  const hidden = hasSpoilers && !showSpoiler;

  const body = hidden ? (
    <button type="button" onClick={() => setShowSpoiler(true)} className="mt-2 block text-sm text-lavender">
      Show spoiler
    </button>
  ) : (
    <>
      <p className="mt-2 whitespace-pre-line text-sm leading-6">{review.body}</p>
      {hasSpoilers && (
        <button type="button" onClick={() => setShowSpoiler(false)} className="mt-1 block text-sm text-lavender">
          Hide spoiler
        </button>
      )}
    </>
  );

  if (showTitle) {
    return (
      <article className="flex gap-4 border-b border-line py-5">
        <Link to={`/titles/${review.title_id}`} className="shrink-0">
          <img
            src={review.poster_url}
            alt={review.title}
            className="h-24 w-16 rounded object-cover shadow-md transition-transform duration-150 hover:-translate-y-0.5"
          />
        </Link>

        <div className="min-w-0 flex-1">
          <div className="flex items-center gap-2">
            <Avatar name={review.display_name || review.username} src={picture} size="h-6 w-6 text-xs" />
            <Link to={`/u/${review.username}`} className="text-sm text-muted hover:text-snow">
              {review.username}
            </Link>
          </div>

          <Link to={`/titles/${review.title_id}`} className="mt-1 block hover:underline">
            <span className="font-display text-xl font-semibold leading-snug">{review.title}</span>{" "}
            <span className="text-base text-muted">{review.year}</span>
          </Link>

          <div className="mt-1">
            <StarRating value={review.rating} size="text-sm" />
          </div>

          {body}
          <ReviewActions review={review} />
        </div>
      </article>
    );
  }

  // On a title page: the same card as a comment on a list
  return (
    <article className="flex gap-4 border-b border-line py-5 last:border-0 last:pb-0">
      <Link to={`/u/${review.username}`} className="shrink-0">
        <Avatar name={review.display_name || review.username} src={picture} size="h-10 w-10 text-base" />
      </Link>

      <div className="min-w-0 flex-1">
        <p className="text-sm">
          <Link to={`/u/${review.username}`} className="font-semibold hover:underline">
            {review.display_name || review.username}
          </Link>
          <span className="ml-2 text-xs text-muted">{timeAgo(review.created_at)}</span>
        </p>
        <div className="mt-1">
          <StarRating value={review.rating} size="text-sm" />
        </div>

        {body}
        <ReviewActions review={review} />
      </div>
    </article>
  );
}
