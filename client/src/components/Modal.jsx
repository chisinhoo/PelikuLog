// A popup box. Clicking the dark background closes it.
// Add "wide" for popups that show a lot of text.
export default function Modal({ title, onClose, wide = false, children }) {
  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 p-3 sm:p-6"
      onClick={onClose}
    >
      <div
        className={`max-h-[90vh] w-full overflow-y-auto ${wide ? "max-w-2xl" : "max-w-md"} rounded-xl border border-line bg-raised p-5 shadow-2xl sm:p-6`}
        onClick={(event) => event.stopPropagation()}
        role="dialog"
        aria-modal="true"
      >
        <h2 className="mb-4 font-display text-xl font-semibold sm:text-2xl">{title}</h2>
        {children}
      </div>
    </div>
  );
}
