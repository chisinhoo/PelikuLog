import StarRating from "./StarRating";
import Icon from "./Icon";

// Clickable stars that filter by rating, the same stars as the log form.
// Click a star (left half for .5) to show only that rating; click it again or the x to show all.
// value is 0 when no rating is picked.
export default function RatingFilter({ value, onChange }) {
  return (
    <div className="flex h-[34px] w-full items-center gap-2 rounded-lg border border-line bg-surface px-3 sm:w-auto">
      <span className="text-xs text-muted">Rating</span>
      <StarRating
        value={value}
        size="text-lg"
        onChange={(rating) => onChange(rating === value ? 0 : rating)}
      />
      {value > 0 ? (
        <button type="button" onClick={() => onChange(0)} aria-label="Show every rating" className="text-muted hover:text-snow">
          <Icon name="x" size={14} />
        </button>
      ) : (
        <span className="w-3.5" />
      )}
    </div>
  );
}
