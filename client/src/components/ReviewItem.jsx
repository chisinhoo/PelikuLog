import { useState } from "react";
import { Link } from "react-router-dom";
import Avatar from "./Avatar";
import StarRating from "./StarRating";
import ReviewActions from "./ReviewActions";

// One review: who wrote it, the stars and the text.
// showTitle adds the title name (used on the home page and profiles).
export default function ReviewItem({ review, showTitle = false }) {
  const [showSpoiler, setShowSpoiler] = useState(false);
  const hidden = review.has_spoilers && !showSpoiler;

  return (
    <article className="flex gap-3 border-b border-line py-5">
      <Avatar name={review.display_name || review.username} />

      <div className="min-w-0 flex-1">
        <div className="flex items-center gap-3">
          <Link to={`/u/${review.username}`} className="text-sm font-semibold hover:underline">
            {review.username}
          </Link>
          <StarRating value={review.rating} size="text-sm" />
        </div>

        {showTitle && (
          <Link to={`/titles/${review.title_id}`} className="text-xs text-muted hover:text-snow">
            {review.title}
          </Link>
        )}

        {hidden ? (
          <button type="button" onClick={() => setShowSpoiler(true)} className="mt-2 block text-sm text-lavender">
            Show spoiler
          </button>
        ) : (
          <p className="mt-2 whitespace-pre-line text-sm leading-6">{review.body}</p>
        )}

        <ReviewActions review={review} />
      </div>
    </article>
  );
}
