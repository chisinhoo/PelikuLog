import { statusInfo } from "../utils/format";

// A small pill with a colored dot, e.g. "• Watching"
export default function StatusBadge({ status }) {
  const info = statusInfo(status);

  return (
    <span className="inline-flex items-center gap-2 rounded-full border border-line px-3 py-1 text-xs">
      <span className={`h-2 w-2 rounded-full ${info.color}`} />
      {info.label}
    </span>
  );
}
