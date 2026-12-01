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
      <div className="mt-0.5 flex items-center justify-between text-xs text-muted">
        <span>{title.year}</span>
        {showRating && title.avg_rating ? (
          // Reviewed on PelikuLog: a garnet badge, out of 5
          <span className="rounded-full bg-garnet px-2 py-0.5 text-[11px] font-semibold text-white">
            <span className="text-gold">★</span> {Number(title.avg_rating).toFixed(1)} <span className="font-normal">PelikuLog</span>
          </span>
        ) : showRating && title.tmdb_rating ? (
          // No PelikuLog reviews yet: the TMDB rating in gray, out of 10
          <span title="TMDB rating out of 10" className="flex items-center gap-1">
            ★ {Number(title.tmdb_rating).toFixed(1)}/10
            <span className="rounded border border-line px-1 text-[10px] leading-4">TMDB</span>
          </span>
        ) : null}
      </div>
    </Link>
  );
}