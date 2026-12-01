import { useState } from "react";
import ConfirmModal from "./ConfirmModal";
import ReportViewModal from "./ReportViewModal";
import { formatDate } from "../utils/format";

// Whole days since a date, e.g. 3
function daysSince(value) {
  return Math.floor((Date.now() - new Date(value).getTime()) / (24 * 60 * 60 * 1000));
}

// Reports table used by the admin dashboard and the reports page.
// onResolve(reportId) and onRemoveReview(reviewId) come from the page.
export default function ReportsTable({ reports, onResolve, onRemoveReview }) {
  const [removing, setRemoving] = useState(null);
  const [viewing, setViewing] = useState(null);

  async function confirmRemove() {
    await onRemoveReview(removing.review_id);
    setRemoving(null);
    setViewing(null);
  }

  if (reports.length === 0) {
    return <p className="mt-4 text-base text-muted">No reports. All quiet.</p>;
  }

  return (
    <>
      <table className="admin-table">
        <thead>
          <tr>
            <th>Title</th>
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
              <td className="font-semibold">{report.title}</td>
              <td>{report.reason}</td>
              <td>@{report.reported_by}</td>
              <td className="whitespace-nowrap">
                {formatDate(report.created_at)}
                {report.status === "open" && (
                  <p className={`text-sm ${daysSince(report.created_at) >= 3 ? "text-gold" : "text-muted"}`}>
                    {daysSince(report.created_at) < 1
                      ? "Open since today"
                      : `Open for ${daysSince(report.created_at)} ${daysSince(report.created_at) === 1 ? "day" : "days"}`}
                  </p>
                )}
              </td>
              <td>
                <span className="pill">
                  <span className={`h-2 w-2 rounded-full ${report.status === "open" ? "bg-gold" : "bg-completed"}`} />
                  {report.status === "open" ? "Open" : "Resolved"}
                </span>
              </td>
              <td>
                <div className="flex flex-wrap gap-2">
                  <button type="button" onClick={() => setViewing(report)} className="btn-view">
                    View
                  </button>
                  <button
                    type="button"
                    disabled={report.status === "resolved"}
                    onClick={() => onResolve(report.id)}
                    className="btn-success"
                  >
                    Resolve
                  </button>
                  <button type="button" onClick={() => setRemoving(report)} className="btn-delete">
                    Remove review
                  </button>
                </div>
              </td>
            </tr>
          ))}
        </tbody>
      </table>

      {viewing && (
        <ReportViewModal
          report={viewing}
          onClose={() => setViewing(null)}
          onResolve={async () => {
            await onResolve(viewing.id);
            setViewing(null);
          }}
          onRemove={() => setRemoving(viewing)}
        />
      )}

      {removing && (
        <ConfirmModal
          title="Remove this review?"
          message={`The review of ${removing.title} will be deleted, together with its likes, comments and reports.`}
          confirmText="Remove review"
          onConfirm={confirmRemove}
          onClose={() => setRemoving(null)}
        />
      )}
    </>
  );
}
