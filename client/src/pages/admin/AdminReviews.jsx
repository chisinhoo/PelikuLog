import { useEffect, useState } from "react";
import api, { errorMessage } from "../../services/api";
import StarRating from "../../components/StarRating";
import Icon from "../../components/Icon";
import ConfirmModal from "../../components/ConfirmModal";
import Toast from "../../components/Toast";
import LoadMore from "../../components/LoadMore";
import { formatDate } from "../../utils/format";

// Every rating a review can have, from 5 stars down to half a star
const RATINGS = [5, 4.5, 4, 3.5, 3, 2.5, 2, 1.5, 1, 0.5];

export default function AdminReviews() {
  const [reviews, setReviews] = useState(null); // null = still loading
  const [search, setSearch] = useState("");
  const [rating, setRating] = useState("");
  const [sort, setSort] = useState("newest");
  const [removing, setRemoving] = useState(null);
  const [toast, setToast] = useState(null);
  const [limit, setLimit] = useState(25); // rows shown before "Load more"

  async function loadReviews() {
    const response = await api.get("/admin/reviews", { params: { q: search, rating, sort } });
    setReviews(response.data);
  }

  useEffect(() => {
    setLimit(25);
    loadReviews().catch(console.error);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [search, rating, sort]);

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

      <div className="mt-6 flex items-center gap-4">
        <div className="relative w-96">
          <Icon name="search" className="absolute left-3 top-1/2 -translate-y-1/2 text-muted" />
          <input
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search by title, author or text"
            className="input py-2.5 pl-9 text-base"
          />
        </div>

        <select value={rating} onChange={(e) => setRating(e.target.value)} aria-label="Filter by rating" className="input w-52 py-2.5">
          <option value="">All ratings</option>
          {RATINGS.map((value) => (
            <option key={value} value={value}>
              {value} {value === 1 ? "star" : "stars"}
            </option>
          ))}
        </select>

        <select value={sort} onChange={(e) => setSort(e.target.value)} aria-label="Sort reviews" className="input w-44 py-2.5">
          <option value="newest">Newest first</option>
          <option value="oldest">Oldest first</option>
        </select>
      </div>

      {reviews === null ? (
        <p className="mt-6 text-base text-muted">Loading reviews...</p>
      ) : reviews.length === 0 ? (
        <p className="mt-6 text-base text-muted">
          {search || rating ? "No reviews match these filters." : "No reviews yet."}
        </p>
      ) : (
        // table-fixed + the widths below give the Review column the most space
        <table className="admin-table mt-6 table-fixed">
          <thead>
            <tr>
              <th className="w-[18%]">Title</th>
              <th className="w-[12%]">Author</th>
              <th className="w-[12%]">Rating</th>
              <th>Review</th>
              <th className="w-[11%]">Date</th>
              <th className="w-[11%]">Action</th>
            </tr>
          </thead>
          <tbody>
            {reviews.slice(0, limit).map((review) => (
              <tr key={review.id}>
                <td className="font-semibold">{review.title}</td>
                <td>@{review.username}</td>
                <td>
                  <StarRating value={review.rating} size="text-sm" />
                  <p className="text-sm text-muted">{Number(review.rating)} of 5</p>
                </td>
                <td>
                  <p className="line-clamp-3 leading-7" title={review.body}>{review.body}</p>
                </td>
                <td className="whitespace-nowrap text-muted">{formatDate(review.created_at)}</td>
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

      {reviews && reviews.length > limit && <LoadMore onClick={() => setLimit(limit + 25)} />}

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
