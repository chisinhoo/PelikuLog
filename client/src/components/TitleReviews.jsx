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
    <section className="mt-12">
      <div className="flex items-center justify-between border-b border-line pb-3">
        <h2 className="section-title">Reviews</h2>
        {released || myReview ? (
          <button type="button" onClick={openModal} className="btn-text">
            {myReview ? "Edit your review" : "Write a review"}
          </button>
        ) : (
          <span className="text-sm text-muted">You can review it once it comes out</span>
        )}
      </div>

      {reviews.length === 0 ? (
        <p className="mt-4 text-sm text-muted">No reviews yet. Be the first to write one.</p>
      ) : (
        <>
          {reviews.slice(0, limit).map((review) => <ReviewItem key={review.id} review={review} />)}
          {reviews.length > limit && <LoadMore onClick={() => setLimit(limit + PAGE_SIZE)} />}
        </>
      )}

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

