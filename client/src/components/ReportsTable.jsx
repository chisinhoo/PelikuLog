import { formatDate } from "../utils/format";

// Reports table used by the admin dashboard and the reports page
export default function ReportsTable({ reports, onResolve, onRemoveReview }) {
  if (reports.length === 0) {
    return <p className="mt-4 text-sm text-muted">No reports. All quiet.</p>;
  }

  return (
    <table className="admin-table">
      <thead>
        <tr>
          <th>Title</th>
          <th>Reason</th>
          <th>Reported by</th>
          <th>Date</th>
          <th>Status</th>
          <th>Action</th>
        </tr>
      </thead>
      <tbody>
        {reports.map((report) => (
          <tr key={report.id}>
            <td>{report.title}</td>
            <td>{report.reason}</td>
            <td>@{report.reported_by}</td>
            <td>{formatDate(report.created_at)}</td>
            <td className="capitalize">{report.status}</td>
            <td>
              <div className="flex gap-4">
                <button
                  type="button"
                  disabled={report.status === "resolved"}
                  onClick={() => onResolve(report.id)}
                  className="font-semibold disabled:text-muted"
                >
                  Resolve
                </button>
                {onRemoveReview && (
                  <button type="button" onClick={() => onRemoveReview(report.review_id)} className="text-danger">
                    Remove review
                  </button>
                )}
              </div>
            </td>
          </tr>
        ))}
      </tbody>
    </table>
  );
}
