import { useState } from "react";
import { Link, useSearchParams } from "react-router-dom";
import api, { errorMessage } from "../services/api";
import Icon from "./Icon";
import FavoritePicker from "./FavoritePicker";
import Toast from "./Toast";

// Top 5 favorite films and top 5 favorite series on a profile, with a switch between them.
// The owner fills empty spots with the + box and removes a favorite with the x.
export default function Favorites({ favorites, isMe, onChange }) {
  // Films or Series, kept in the address (?favorites=series) so Back returns to the same one
  const [searchParams, setSearchParams] = useSearchParams();
  const kind = searchParams.get("favorites") === "series" ? "series" : "film";

  function setKind(value) {
    const next = new URLSearchParams(searchParams);

    if (value === "series") {
      next.set("favorites", "series");
    } else {
      next.delete("favorites");
    }

    // replace: no extra Back step; keepScroll: the page doesn't jump to the top
    setSearchParams(next, { replace: true, state: { keepScroll: true } });
  }
  const [picking, setPicking] = useState(null); // the spot (1 to 5) being filled
  const [dragIndex, setDragIndex] = useState(null); // the favorite being dragged
  const [toast, setToast] = useState(null);
  const slots = favorites[kind];

  // Other people only see favorites when there is at least one
  if (!isMe && [...favorites.film, ...favorites.series].every((title) => !title)) return null;

  async function save(position, titleId) {
    try {
      await api.put("/users/me/favorites", { kind, position, title_id: titleId });
      await onChange();
    } catch (err) {
      setToast({ text: errorMessage(err, "Unable to save your favorites."), error: true });
    }
  }

  // Swaps the dragged favorite with the spot it was dropped on, then saves the order
  async function dropOn(target) {
    if (dragIndex === null || dragIndex === target) return;

    const ids = slots.map((title) => (title ? title.id : null));
    [ids[dragIndex], ids[target]] = [ids[target], ids[dragIndex]];
    setDragIndex(null);

    try {
      await api.put("/users/me/favorites/order", { kind, title_ids: ids });
      await onChange();
    } catch (err) {
      setToast({ text: errorMessage(err, "Unable to move your favorites."), error: true });
    }
  }

  async function handlePick(title) {
    const position = picking;
    setPicking(null);
    await save(position, title.id);
  }

  return (
    <section className="mt-10">
      <div className="mx-auto mb-5 flex max-w-4xl items-center gap-4">
        <h2 className="section-title">Favorites</h2>

        <div className="flex rounded-full border border-line p-0.5 text-sm">
          {[["film", "Films"], ["series", "Series"]].map(([value, label]) => (
            <button
              key={value}
              type="button"
              onClick={() => setKind(value)}
              className={`rounded-full px-3 py-1 ${
                kind === value ? "bg-garnet text-white" : "text-muted hover:text-snow"
              }`}
            >
              {label}
            </button>
          ))}
        </div>
      </div>

      <div className="mx-auto grid max-w-4xl grid-cols-5 gap-2 sm:gap-6">
        {slots.map((title, index) =>
          title ? (
            <div
              key={title.id}
              draggable={isMe}
              onDragStart={(e) => {
                e.dataTransfer.setData("text/plain", String(index));
                setDragIndex(index);
              }}
              onDragEnd={() => setDragIndex(null)}
              onDragOver={(e) => isMe && e.preventDefault()}
              onDrop={() => dropOn(index)}
              className={`group relative ${isMe ? "cursor-grab active:cursor-grabbing" : ""} ${dragIndex === index ? "opacity-40" : ""}`}
            >
              <Link
                to={`/titles/${title.id}`}
                title={title.year ? `${title.title} (${title.year})` : title.title}
                draggable={false}
                className="block"
              >
                <img
                  src={title.poster_url}
                  alt={title.title}
                  draggable={false}
                  className="aspect-[2/3] w-full rounded object-cover ring-1 ring-white/5 transition-transform duration-150 group-hover:-translate-y-1"
                />
              </Link>
              {isMe && (
                <button
                  type="button"
                  onClick={() => save(index + 1, null)}
                  aria-label={`Remove ${title.title} from favorites`}
                  className="absolute right-1 top-1 hidden rounded-full bg-black/80 p-1 text-snow hover:text-danger group-hover:block sm:right-2 sm:top-2 sm:p-1.5 [@media(hover:none)]:block"
                >
                  <Icon name="x" size={14} />
                </button>
              )}
            </div>
          ) : isMe ? (
            <button
              key={`empty-${index}`}
              type="button"
              onClick={() => setPicking(index + 1)}
              onDragOver={(e) => e.preventDefault()}
              onDrop={() => dropOn(index)}
              aria-label="Add a favorite"
              className="flex aspect-[2/3] w-full items-center justify-center rounded border-2 border-dashed border-line text-3xl font-light text-muted transition-colors hover:border-lavender hover:text-snow sm:text-5xl"
            >
              +
            </button>
          ) : (
            <div key={`empty-${index}`} className="aspect-[2/3] rounded border border-line bg-surface" />
          )
        )}
      </div>

      {picking && <FavoritePicker kind={kind} onPick={handlePick} onClose={() => setPicking(null)} />}
      {toast && <Toast toast={toast} onClose={() => setToast(null)} />}
    </section>
  );
}
