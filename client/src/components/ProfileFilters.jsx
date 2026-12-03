import { GENRES } from "../utils/format";
import RatingFilter from "./RatingFilter";

// The Sort and Genre dropdowns above a profile tab, on the right.
// sorts: [{ value, label }]. Anything inside (like Films / Series tabs) goes on the left.
// Pass rating and onRating to add the clickable rating stars.
export default function ProfileFilters({ sorts, sort, onSort, genre, onGenre, rating, onRating, children }) {
  return (
    <div className="mb-6 flex flex-wrap items-end gap-3 sm:gap-4">
      <div className="w-full sm:w-auto sm:flex-1">{children}</div>

      {onRating && <RatingFilter value={rating} onChange={onRating} />}

      <select
        value={sort}
        onChange={(e) => onSort(e.target.value)}
        aria-label="Sort"
        className="input min-w-0 flex-1 py-1.5 sm:w-48 sm:flex-none"
      >
        {sorts.map((item) => (
          <option key={item.value} value={item.value}>{item.label}</option>
        ))}
      </select>

      <select
        value={genre}
        onChange={(e) => onGenre(e.target.value)}
        aria-label="Genre"
        className="input min-w-0 flex-1 py-1.5 sm:w-40 sm:flex-none"
      >
        <option value="">All genres</option>
        {GENRES.map((name) => (
          <option key={name} value={name}>{name}</option>
        ))}
      </select>
    </div>
  );
}
