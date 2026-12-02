import { Link } from "react-router-dom";
import StarRating from "./StarRating";
import Icon from "./Icon";

const NO_POSTER = "https://placehold.co/300x450/14122A/A9A4C9?text=No+poster";

// Posters, 8 per row. Under each one: the member's stars, a speech bubble if they
// reviewed it and a heart if they liked it.
// items: [{ id, title, year, poster_url, rating?, reviewed?, liked? }]
export default function TitleGrid({ items, empty }) {
  if (items.length === 0) {
    return <p className="text-sm text-muted">{empty}</p>;
  }

  return (
    <div className="grid grid-cols-8 gap-4">
      {items.map((item) => (
        <div key={item.id}>
          <Link
            to={`/titles/${item.id}`}
            title={item.year ? `${item.title} (${item.year})` : item.title}
            className="group block"
          >
            <img
              src={item.poster_url || NO_POSTER}
              alt={item.title}
              className="aspect-[2/3] w-full rounded object-cover transition-transform duration-150 group-hover:-translate-y-1"
            />
          </Link>

          <div className="mt-1.5 flex h-4 items-center gap-1.5 text-muted">
            {item.rating ? <StarRating value={item.rating} size="text-xs" /> : null}
            {Boolean(item.reviewed) && <Icon name="comment" size={12} />}
            {Boolean(item.liked) && (
              <span className="text-garnet-hover">
                <Icon name="heart" size={12} filled />
              </span>
            )}
          </div>
        </div>
      ))}
    </div>
  );
}
