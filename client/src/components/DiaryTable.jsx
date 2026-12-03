import { Link } from "react-router-dom";
import StarRating from "./StarRating";
import StatusBadge from "./StatusBadge";
import Icon from "./Icon";
import { STATUSES, formatDate, statusInfo } from "../utils/format";

// The clapperboard-style diary table.
// When "editable" is true, each row gets a status dropdown, an edit button and a delete button.
export default function DiaryTable({ entries, editable = false, onStatusChange, onEdit, onDelete }) {
  return (
    <div className="overflow-x-auto rounded-lg border border-chalk/60 bg-black">
      <div className="slate-bar min-w-[720px]" />

      <table className="w-full min-w-[720px] text-left text-sm">
        <thead>
          <tr className="border-b border-chalk/40 text-xs text-muted">
            <th className="w-14 p-3"></th>
            <th className="p-3">Title</th>
            <th className="p-3">Year</th>
            <th className="p-3">Status</th>
            <th className="p-3">Your rating</th>
            <th className="p-3 text-center">Liked</th>
            <th className="p-3">Watched on</th>
            {editable && <th className="w-24 p-3">Edit</th>}
          </tr>
        </thead>

        <tbody>
          {entries.map((entry) => (
            <tr key={entry.id} className="border-b border-chalk/20 last:border-0">
              <td className="p-3">
                <img src={entry.poster_url} alt="" className="h-12 w-8 rounded object-cover" />
              </td>
              <td className="p-3 font-semibold">
                <Link to={`/titles/${entry.title_id}`} className="hover:underline">{entry.title}</Link>
              </td>
              <td className="p-3">{entry.year}</td>
              <td className="p-3">
                {editable ? (
                  <div className="relative inline-flex items-center">
                    <span className={`absolute left-3 h-2 w-2 rounded-full ${statusInfo(entry.status).color}`} />
                    <select
                      value={entry.status}
                      onChange={(e) => onStatusChange(entry, e.target.value)}
                      aria-label={`Status of ${entry.title}`}
                      className="rounded-full border border-line bg-black py-1 pl-7 text-xs"
                    >
                      {STATUSES.map((status) => (
                        <option key={status.value} value={status.value}>{status.label}</option>
                      ))}
                    </select>
                  </div>
                ) : (
                  <StatusBadge status={entry.status} />
                )}
              </td>
              <td className="p-3">
                {entry.rating ? <StarRating value={entry.rating} size="text-sm" /> : "—"}
              </td>
              <td className="p-3 text-center">
                {entry.liked ? (
                  <span className="inline-flex text-garnet-hover" aria-label="Liked">
                    <Icon name="heart" size={14} filled />
                  </span>
                ) : (
                  <span className="text-muted">—</span>
                )}
              </td>
              <td className="p-3">{formatDate(entry.watched_on)}</td>
              {editable && (
                <td className="p-3">
                  <div className="flex gap-3 text-muted">
                    <button type="button" onClick={() => onEdit(entry)} aria-label="Edit" className="hover:text-snow">
                      <Icon name="pencil" />
                    </button>
                    <button type="button" onClick={() => onDelete(entry)} aria-label="Delete" className="hover:text-danger">
                      <Icon name="trash" />
                    </button>
                  </div>
                </td>
              )}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
