// The genres used by the genre filters
export const GENRES = [
  "Action", "Adventure", "Animation", "Comedy", "Crime", "Documentary", "Drama",
  "Family", "Fantasy", "Horror", "Music", "Mystery", "Romance", "Sci-Fi", "Thriller"
];

// Watch statuses with their labels and badge colors
export const STATUSES = [
  { value: "plan", label: "Plan to watch", color: "bg-plan" },
  { value: "watching", label: "Watching", color: "bg-watching" },
  { value: "completed", label: "Completed", color: "bg-completed" }
];

export function statusInfo(value) {
  return STATUSES.find((status) => status.value === value) || STATUSES[0];
}

// "2025-02-16" -> "Feb 16, 2025"
export function formatDate(value) {
  if (!value) return "—";

  const [year, month, day] = value.slice(0, 10).split("-").map(Number);

  return new Date(year, month - 1, day).toLocaleDateString("en-US", {
    month: "short",
    day: "numeric",
    year: "numeric"
  });
}

// 132 -> "2h 12m"
export function formatRuntime(minutes, type) {
  if (!minutes) return "";

  const hours = Math.floor(minutes / 60);
  const mins = minutes % 60;
  const text = hours ? `${hours}h ${mins}m` : `${mins}m`;

  return type === "series" ? `${text} per episode` : text;
}

// "2026-11-28 14:00:00" -> "2 hours ago"
export function timeAgo(value) {
  const seconds = (Date.now() - new Date(value.replace(" ", "T")).getTime()) / 1000;

  if (seconds < 60) return "Just now";
  if (seconds < 3600) return `${Math.floor(seconds / 60)} minutes ago`;
  if (seconds < 86400) return `${Math.floor(seconds / 3600)} hours ago`;
  if (seconds < 172800) return "Yesterday";

  return formatDate(value);
}

// Today's date as "2026-11-28" (for date inputs)
export function today() {
  const now = new Date();
  const month = String(now.getMonth() + 1).padStart(2, "0");
  const day = String(now.getDate()).padStart(2, "0");

  return `${now.getFullYear()}-${month}-${day}`;
}
