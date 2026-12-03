import { Link } from "react-router-dom";
import Icon from "./Icon";
import { useLikes } from "../context/LikesContext";

// The big cinematic banner at the top of the home page
export default function FeaturedBanner({ title }) {
  const { likedIds } = useLikes();

  if (!title) {
    return <div className="mx-auto h-[460px] max-w-[1440px] animate-pulse bg-surface/60 md:h-[560px]" />;
  }

  const meta = [title.year, title.type === "series" ? "Series" : "Film", title.genres]
    .filter(Boolean)
    .join(", ");

  return (
    <section className="relative mx-auto h-[460px] max-w-[1440px] overflow-hidden md:h-[560px]">
      {title.backdrop_url && (
        <img src={title.backdrop_url} alt="" className="absolute inset-0 h-full w-full object-cover" />
      )}
      <div className="featured-shade absolute inset-0" />
      {/* Fades every edge into the page, so the banner has no hard border */}
      <div className="featured-edges absolute inset-0" />

      <div className="relative mx-auto flex h-full max-w-[1200px] items-end gap-6 px-4 pb-8 sm:px-6 md:gap-10">
        <div className="relative hidden w-40 shrink-0 sm:block md:w-56">
          <img
            src={title.poster_url}
            alt={title.title}
            className="w-full rounded-lg shadow-2xl ring-1 ring-white/10"
          />
          {likedIds.has(title.id) && (
            <span title="You liked this" className="absolute right-2.5 top-2.5 rounded-full bg-black/80 p-2 text-garnet-hover shadow-lg">
              <Icon name="heart" size={18} filled />
            </span>
          )}
        </div>

        <div className="max-w-2xl">
          <p className="text-sm font-semibold text-gold">Featured of the Day</p>
          <h1 className="mt-2 font-display text-3xl font-semibold leading-tight md:text-5xl">{title.title}</h1>
          <p className="mt-2 text-muted">{meta}</p>

          <div className="mt-3 flex flex-wrap items-center gap-x-4 gap-y-2 text-sm">
            {/* Reviewed on PelikuLog: the garnet badge, out of 5 */}
            {title.avg_rating && (
              <span className="rounded-full bg-garnet px-3 py-1 font-semibold text-white">
                <span className="text-gold">★</span> {Number(title.avg_rating).toFixed(1)} <span className="font-normal">PelikuLog</span>
              </span>
            )}

            {title.tmdb_rating && (
              <p className="flex items-center gap-1.5">
                <span className="text-lg leading-none text-gold">★</span>
                <strong>{title.tmdb_rating.toFixed(1)}</strong>
                <span className="text-muted">/10 on TMDB</span>
              </p>
            )}
          </div>

          <p className="mt-4 line-clamp-3 max-w-xl leading-7">{title.overview}</p>

          <Link to={`/titles/${title.id}`} className="btn-primary mt-6 inline-block px-6 py-2.5 text-base">
            View details
          </Link>
        </div>
      </div>
    </section>
  );
}
