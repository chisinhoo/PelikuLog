// A popup box. Clicking the dark background closes it.
// Add "wide" for popups that show a lot of text.
export default function Modal({ title, onClose, wide = false, children }) {
  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 p-6"
      onClick={onClose}
    >
      <div
        className={`w-full ${wide ? "max-w-2xl" : "max-w-md"} rounded-xl border border-line bg-raised p-6 shadow-2xl`}
        onClick={(event) => event.stopPropagation()}
        role="dialog"
        aria-modal="true"
      >
        <h2 className="mb-4 font-display text-2xl font-semibold">{title}</h2>
        {children}
      </div>
    </div>
  );
}
