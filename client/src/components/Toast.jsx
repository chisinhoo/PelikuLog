import { useEffect } from "react";
import Icon from "./Icon";

// A small notification in the bottom-right corner that hides itself.
// toast = { text: "Title deleted.", error: false }
export default function Toast({ toast, onClose }) {
  useEffect(() => {
    const timer = setTimeout(onClose, 3500);
    return () => clearTimeout(timer);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [toast]);

  return (
    <div
      role="status"
      className={`fixed bottom-6 right-6 z-50 flex w-80 items-start gap-3 rounded-lg border border-line border-l-4 bg-raised px-4 py-3 text-base shadow-2xl ${
        toast.error ? "border-l-danger" : "border-l-completed"
      }`}
    >
      <p className="flex-1">{toast.text}</p>
      <button type="button" onClick={onClose} aria-label="Close" className="mt-1 text-muted hover:text-snow">
        <Icon name="x" size={14} />
      </button>
    </div>
  );
}
