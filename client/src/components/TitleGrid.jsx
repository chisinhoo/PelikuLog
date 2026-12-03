import { useState } from "react";
import { Link } from "react-router-dom";
import StarRating from "./StarRating";
import Icon from "./Icon";
import LoadMore from "./LoadMore";

const NO_POSTER = "https://placehold.co/300x450/14122A/A9A4C9?text=No+poster";

// Posters, 8 per row. Under each one: the member's stars, a speech bubble if they
// reviewed it and a heart if they liked it.
// items: [{ id, title, year, poster_url, rating?, reviewed?, liked? }]
// pageSize: how many to show before "Load more" (40 is 5 rows). Leave it out to show them all.
export default function TitleGrid({ items, empty, pageSize }) {
  const [limit, setLimit] = useState(pageSize || Infinity);

  if (items.length === 0) {
    return <p className="text-sm text-muted">{empty}</p>;
  }

  return (
    <>
      <div className="grid grid-cols-3 gap-3 sm:grid-cols-4 sm:gap-4 md:grid-cols-6 lg:grid-cols-8">
        {items.slice(0, limit).map((item) => (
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

      {items.length > limit && <LoadMore onClick={() => setLimit(limit + pageSize)} />}
    </>
  );
}
