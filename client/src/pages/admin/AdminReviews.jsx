import { useEffect, useState } from "react";
import api, { errorMessage } from "../../services/api";
import StarRating from "../../components/StarRating";
import ConfirmModal from "../../components/ConfirmModal";
import Toast from "../../components/Toast";
import { formatDate } from "../../utils/format";

export default function AdminReviews() {
  const [reviews, setReviews] = useState(null); // null = still loading
  const [removing, setRemoving] = useState(null);
  const [toast, setToast] = useState(null);

  async function loadReviews() {
    const response = await api.get("/admin/reviews");
    setReviews(response.data);
  }

  useEffect(() => {
    loadReviews().catch(console.error);
  }, []);

  async function confirmRemove() {
    try {
      await api.delete(`/admin/reviews/${removing.id}`);
      setToast({ text: `The review by @${removing.username} was removed.` });
      setRemoving(null);
      await loadReviews();
    } catch (err) {
      setToast({ text: errorMessage(err, "Unable to remove the review."), error: true });
      setRemoving(null);
    }
  }

  return (
    <div>
      <h1 className="heading">Reviews</h1>

      {reviews === null ? (
        <p className="mt-6 text-base text-muted">Loading reviews...</p>
      ) : reviews.length === 0 ? (
        <p className="mt-6 text-base text-muted">No reviews yet.</p>
      ) : (
        // table-fixed + the widths below give the Review column the most space
        <table className="admin-table mt-6 table-fixed">
          <thead>
            <tr>
              <th className="w-[18%]">Title</th>
              <th className="w-[13%]">Author</th>
              <th className="w-[13%]">Rating</th>
              <th>Review</th>
              <th className="w-[11%]">Action</th>
            </tr>
          </thead>
          <tbody>
            {reviews.map((review) => (
              <tr key={review.id}>
                <td className="font-semibold">{review.title}</td>
                <td>@{review.username}</td>
                <td>
                  <StarRating value={review.rating} size="text-sm" />
                  <p className="text-sm text-muted">{Number(review.rating)} of 5</p>
                </td>
                <td>
                  <p className="line-clamp-3 leading-7" title={review.body}>{review.body}</p>
                  <p className="mt-1 text-sm text-muted">{formatDate(review.created_at)}</p>
                </td>
                <td>
                  <button type="button" onClick={() => setRemoving(review)} className="btn-delete">
                    Remove
                  </button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      )}

      {removing && (
        <ConfirmModal
          title="Remove this review?"
          message={`The review of ${removing.title} by @${removing.username} will be deleted, together with its likes, comments and reports.`}
          confirmText="Remove review"
          onConfirm={confirmRemove}
          onClose={() => setRemoving(null)}
        />
      )}

      {toast && <Toast toast={toast} onClose={() => setToast(null)} />}
    </div>
  );
}
