import Modal from "./Modal";
import StarRating from "./StarRating";
import { formatDate } from "../utils/format";

// Shows the reported review in full, so the admin can decide what to do
export default function ReportViewModal({ report, onClose, onResolve, onRemove }) {
  const resolved = report.status === "resolved";

  return (
    <Modal title="Reported review" onClose={onClose} wide>
      <div className="rounded-lg border border-line bg-surface p-5">
        <div className="flex flex-wrap items-center gap-3">
          <span className="font-semibold">@{report.review_author}</span>
          <StarRating value={report.review_rating} size="text-sm" />
          <span className="text-sm text-muted">reviewed {report.title}</span>
        </div>

        {Boolean(report.has_spoilers) && (
          <p className="mt-2 text-sm text-gold">The author marked this review as containing spoilers.</p>
        )}

        <p className="mt-3 max-h-64 overflow-y-auto whitespace-pre-line text-base leading-7">
          {report.review_body}
        </p>
      </div>

      <dl className="mt-5 grid grid-cols-3 gap-4 text-base">
        <div>
          <dt className="text-sm text-muted">Reason</dt>
          <dd className="mt-1 font-semibold">{report.reason}</dd>
        </div>
        <div>
          <dt className="text-sm text-muted">Reported by</dt>
          <dd className="mt-1">@{report.reported_by}</dd>
        </div>
        <div>
          <dt className="text-sm text-muted">Date</dt>
          <dd className="mt-1">{formatDate(report.created_at)}</dd>
        </div>
      </dl>

      <p className="mt-5 text-sm text-muted">
        Resolve keeps the review and marks the report as checked. Remove review deletes the review.
      </p>

      <div className="mt-4 flex flex-wrap justify-end gap-3">
        <button type="button" onClick={onClose} className="btn-secondary">Close</button>
        <button type="button" onClick={onRemove} className="btn-delete">Remove review</button>
        <button type="button" onClick={onResolve} disabled={resolved} className="btn-success">
          {resolved ? "Already resolved" : "Resolve and keep review"}
        </button>
      </div>
    </Modal>
  );
}
