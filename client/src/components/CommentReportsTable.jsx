import { useState } from "react";
import { Link } from "react-router-dom";
import ConfirmModal from "./ConfirmModal";
import { formatDate } from "../utils/format";

// The admin's table of reported list comments.
// onResolve(reportId) and onRemoveComment(commentId) come from the page.
export default function CommentReportsTable({ reports, onResolve, onRemoveComment }) {
  const [removing, setRemoving] = useState(null);

  async function confirmRemove() {
    await onRemoveComment(removing.comment_id);
    setRemoving(null);
  }

  if (reports.length === 0) {
    return <p className="mt-4 text-base text-muted">No reported comments. All quiet.</p>;
  }

  return (
    <>
      <table className="admin-table">
        <thead>
          <tr>
            <th>List</th>
            <th>Comment</th>
            <th>Reason</th>
            <th>Reported by</th>
            <th>Reported</th>
            <th>Status</th>
            <th>Actions</th>
          </tr>
        </thead>
        <tbody>
          {reports.map((report) => (
            <tr key={report.id}>
              <td className="font-semibold">
                <Link to={`/lists/${report.list_id}`} target="_blank" className="hover:underline">
                  {report.list_name}
                </Link>
              </td>
              <td className="max-w-xs">
                <p className="text-sm text-muted">@{report.comment_author}</p>
                <p className="line-clamp-3 whitespace-pre-line">{report.comment_body}</p>
              </td>
              <td>{report.reason}</td>
              <td>@{report.reported_by}</td>
              <td className="whitespace-nowrap">{formatDate(report.created_at)}</td>
              <td>
                <span className="pill">
                  <span className={`h-2 w-2 rounded-full ${report.status === "open" ? "bg-gold" : "bg-completed"}`} />
                  {report.status === "open" ? "Open" : "Resolved"}
                </span>
              </td>
              <td>
                <div className="flex flex-wrap gap-2">
                  <button
                    type="button"
                    disabled={report.status === "resolved"}
                    onClick={() => onResolve(report.id)}
                    className="btn-success"
                  >
                    Resolve
                  </button>
                  <button type="button" onClick={() => setRemoving(report)} className="btn-delete">
                    Remove comment
                  </button>
                </div>
              </td>
            </tr>
          ))}
        </tbody>
      </table>

      {removing && (
        <ConfirmModal
          title="Remove this comment?"
          message={`@${removing.comment_author}'s comment on ${removing.list_name} will be deleted, together with its reports.`}
          confirmText="Remove comment"
          onConfirm={confirmRemove}
          onClose={() => setRemoving(null)}
        />
      )}
    </>
  );
}
