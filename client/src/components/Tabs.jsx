// A row of tabs with counts, e.g. All 312 · Films 240 · Series 72.
// tabs: [{ value, label, count }]. The picked tab is white with a garnet line under it.
export default function Tabs({ tabs, value, onChange }) {
  return (
    <div className="no-scrollbar flex gap-5 overflow-x-auto border-b border-line sm:gap-6">
      {tabs.map((tab) => (
        <button
          key={tab.value}
          type="button"
          onClick={() => onChange(tab.value)}
          className={`-mb-px shrink-0 whitespace-nowrap border-b-2 pb-2.5 text-sm font-medium transition-colors sm:text-base ${
            value === tab.value ? "border-garnet text-snow" : "border-transparent text-muted hover:text-snow"
          }`}
        >
          {tab.label}
          <span className="ml-2 rounded-full bg-raised px-2 py-0.5 text-sm text-muted">
            {Number(tab.count || 0).toLocaleString()}
          </span>
        </button>
      ))}
    </div>
  );
}