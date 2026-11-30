import { Link } from "react-router-dom";

// A poster with its title and year. Lifts up a little on hover.
export default function PosterCard({ title, showRating = false }) {
  return (
    <Link to={`/titles/${title.id}`} className="group block">
      <img
        src={title.poster_url || "https://placehold.co/300x450/14122A/A9A4C9?text=No+poster"}
        alt={title.title}
        className="aspect-[2/3] w-full rounded object-cover transition-transform duration-150 group-hover:-translate-y-1"
      />
      <p className="mt-2 truncate text-sm font-semibold">{title.title}</p>
      <div className="flex justify-between text-xs text-muted">
        <span>{title.year}</span>
        {showRating && title.avg_rating ? (
          <span>
            <span className="text-gold">★</span> {Number(title.avg_rating).toFixed(1)}
          </span>
        ) : showRating && title.tmdb_rating ? (
          <span title="TMDB rating out of 10">
            <span className="text-gold">★</span> {Number(title.tmdb_rating).toFixed(1)}{" "}
            <span className="text-[10px]">on TMDB</span>
          </span>
        ) : null}
      </div>
    </Link>
  );
}
