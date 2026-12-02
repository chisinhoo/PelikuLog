import { useEffect } from "react";
import Icon from "./Icon";

// A notification in the bottom-right corner that hides itself after 3.5 seconds.
// toast = { text: "Title deleted.", error: false }
export default function Toast({ toast, onClose }) {
  useEffect(() => {
    const timer = setTimeout(onClose, 3500);
    return () => clearTimeout(timer);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [toast]);

  const color = toast.error ? "text-danger" : "text-completed";

  return (
    <div
      role="status"
      className="toast fixed bottom-6 right-6 z-50 w-96 overflow-hidden rounded-xl border border-line bg-raised shadow-2xl"
    >
      <div className="flex items-start gap-3 px-4 py-3.5">
        <span className={`mt-0.5 flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-night ${color}`}>
          <Icon name={toast.error ? "alert" : "check"} size={18} />
        </span>

        <div className="min-w-0 flex-1">
          <p className="text-sm font-semibold">{toast.error ? "Something went wrong" : "Done"}</p>
          <p className="mt-0.5 text-sm text-muted">{toast.text}</p>
        </div>

        <button type="button" onClick={onClose} aria-label="Close" className="text-muted hover:text-snow">
          <Icon name="x" size={14} />
        </button>
      </div>

      {/* Shrinks until the notification closes */}
      <div key={toast.text} className={`toast-timer h-1 ${toast.error ? "bg-danger" : "bg-completed"}`} />
    </div>
  );
}
