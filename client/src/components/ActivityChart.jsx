// Two bars per day: reviews (garnet) and diary logs (lavender).
// The tallest bar of the week fills the chart; the others are scaled to it.
export default function ActivityChart({ days }) {
  const max = Math.max(1, ...days.flatMap((day) => [day.reviews, day.logs]));

  return (
    <div className="rounded-xl border border-line bg-surface p-5">
      <div className="flex h-48 items-end gap-6 border-b border-line">
        {days.map((day) => (
          <div key={day.day} className="flex h-full flex-1 items-end justify-center gap-1.5">
            <Bar value={day.reviews} max={max} color="bg-garnet" label="reviews" />
            <Bar value={day.logs} max={max} color="bg-lavender" label="diary logs" />
          </div>
        ))}
      </div>

      <div className="mt-2 flex gap-6">
        {days.map((day) => (
          <p key={day.day} className="flex-1 text-center text-sm text-muted">
            {new Date(`${day.day}T00:00`).toLocaleDateString("en-US", { weekday: "short" })} {Number(day.day.slice(8))}
          </p>
        ))}
      </div>
    </div>
  );
}

// One bar with its number on top
function Bar({ value, max, color, label }) {
  return (
    <div className="flex h-full w-8 flex-col justify-end" title={`${value} ${label}`}>
      <span className="mb-1 text-center text-xs text-muted">{value}</span>
      <div
        className={`rounded-t ${color}`}
        style={{ height: `${(value / max) * 85}%`, minHeight: value > 0 ? 4 : 0 }}
      />
    </div>
  );
}