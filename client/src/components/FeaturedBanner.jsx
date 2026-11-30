import { Link } from "react-router-dom";
import StarRating from "./StarRating";

// The big cinematic banner at the top of the home page
export default function FeaturedBanner({ title }) {
  if (!title) {
    return <div className="h-[460px] animate-pulse rounded-2xl bg-surface" />;
  }

  const meta = [title.year, title.type === "series" ? "Series" : "Film", title.genres]
    .filter(Boolean)
    .join(", ");

  return (
    <section className="relative min-h-[460px] overflow-hidden rounded-2xl border border-line">
      {title.backdrop_url && (
        <img src={title.backdrop_url} alt="" className="absolute inset-0 h-full w-full object-cover" />
      )}
      <div className="featured-shade absolute inset-0" />

      <div className="relative flex min-h-[460px] items-end gap-8 p-10">
        <img
          src={title.poster_url}
          alt={title.title}
          className="w-40 shrink-0 rounded-lg shadow-2xl"
        />

        <div className="max-w-2xl">
          <p className="text-sm font-semibold text-gold">Featured of the Day</p>
          <h1 className="mt-2 font-display text-5xl font-semibold leading-tight">{title.title}</h1>
          <p className="mt-2 text-muted">{meta}</p>

          {title.tmdb_rating && (
            <div className="mt-3 flex items-center gap-2 text-sm">
              <StarRating value={title.tmdb_rating} max={10} />
              <span>{title.tmdb_rating.toFixed(1)}/10 on TMDB</span>
            </div>
          )}

          <p className="mt-4 line-clamp-3 max-w-xl leading-7">{title.overview}</p>

          <Link to={`/titles/${title.id}`} className="btn-primary mt-6 inline-block px-6 py-2.5 text-base">
            View details
          </Link>
        </div>
      </div>
    </section>
  );
}
