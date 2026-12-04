import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import api from "../services/api";
import { useAuth } from "../context/AuthContext";
import ReviewItem from "./ReviewItem";
import ReviewModal from "./ReviewModal";
import Toast from "./Toast";
import LoadMore from "./LoadMore";

const PAGE_SIZE = 10; // reviews shown before "Load more"

// The reviews section at the bottom of a title page.
// logRating: your log's stars. refreshKey: changes after you log, so the reviews load again.
export default function TitleReviews({ titleId, onChange, logRating, refreshKey, released = true }) {
  const { user } = useAuth();
  const navigate = useNavigate();

  const [reviews, setReviews] = useState([]);
  const [showModal, setShowModal] = useState(false);
  const [toast, setToast] = useState(null);
  const [limit, setLimit] = useState(PAGE_SIZE);

  async function loadReviews() {
    const response = await api.get(`/reviews/title/${titleId}`);
    setReviews(response.data);
  }

  useEffect(() => {
    loadReviews().catch(console.error);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [titleId, user, refreshKey]);

  // If I already reviewed this title, the button edits that review
  const myReview = user ? reviews.find((review) => review.user_id === user.id) : null;

  function openModal() {
    if (!user) {
      navigate("/login", { state: { from: `/titles/${titleId}` } });
      return;
    }
    setShowModal(true);
  }

  async function handleSaved(message) {
    setShowModal(false);
    setToast({ text: message });
    await loadReviews();
    onChange();
  }

  return (
    <section className="mt-12 rounded-xl border border-line bg-surface/60 p-4 sm:p-6">
      <div className="flex items-center justify-between gap-4">
        <h2 className="section-title">
          Reviews <span className="ml-1 text-base font-normal text-muted">{reviews.length}</span>
        </h2>
        {released || myReview ? (
          <button type="button" onClick={openModal} className="btn-text">
            {myReview ? "Edit your review" : "Write a review"}
          </button>
        ) : (
          <span className="text-sm text-muted">You can review it once it comes out</span>
        )}
      </div>

      <div className="mt-6 border-t border-line">
        {reviews.length === 0 ? (
          <p className="pt-5 text-sm text-muted">No reviews yet. Be the first to write one.</p>
        ) : (
          reviews.slice(0, limit).map((review) => <ReviewItem key={review.id} review={review} />)
        )}
      </div>
      {reviews.length > limit && <LoadMore onClick={() => setLimit(limit + PAGE_SIZE)} />}

      {showModal && (
        <ReviewModal
          titleId={titleId}
          review={myReview}
          logRating={logRating}
          onClose={() => setShowModal(false)}
          onSaved={handleSaved}
        />
      )}

      {toast && <Toast toast={toast} onClose={() => setToast(null)} />}
    </section>
  );
}

