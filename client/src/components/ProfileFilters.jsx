import { GENRES } from "../utils/format";

// The Sort and Genre dropdowns above a profile tab, on the right.
// sorts: [{ value, label }]. Anything inside (like Films / Series tabs) goes on the left.
export default function ProfileFilters({ sorts, sort, onSort, genre, onGenre, children }) {
  return (
    <div className="mb-6 flex items-end gap-4">
      <div className="flex-1">{children}</div>

      <select
        value={sort}
        onChange={(e) => onSort(e.target.value)}
        aria-label="Sort"
        className="input w-48 py-1.5"
      >
        {sorts.map((item) => (
          <option key={item.value} value={item.value}>{item.label}</option>
        ))}
      </select>

      <select
        value={genre}
        onChange={(e) => onGenre(e.target.value)}
        aria-label="Genre"
        className="input w-40 py-1.5"
      >
        <option value="">All genres</option>
        {GENRES.map((name) => (
          <option key={name} value={name}>{name}</option>
        ))}
      </select>
    </div>
  );
}
