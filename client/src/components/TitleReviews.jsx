import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import api from "../services/api";
import { useAuth } from "../context/AuthContext";
import ReviewItem from "./ReviewItem";
import ReviewModal from "./ReviewModal";
import Toast from "./Toast";

// The reviews section at the bottom of a title page
export default function TitleReviews({ titleId, onChange }) {
  const { user } = useAuth();
  const navigate = useNavigate();

  const [reviews, setReviews] = useState([]);
  const [showModal, setShowModal] = useState(false);
  const [toast, setToast] = useState(null);

  async function loadReviews() {
    const response = await api.get(`/reviews/title/${titleId}`);
    setReviews(response.data);
  }

  useEffect(() => {
    loadReviews().catch(console.error);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [titleId, user]);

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
        <button type="button" onClick={openModal} className="btn-text">
          {myReview ? "Edit your review" : "Write a review"}
        </button>
      </div>

      {reviews.length === 0 ? (
        <p className="mt-4 text-sm text-muted">No reviews yet. Be the first to write one.</p>
      ) : (
        reviews.map((review) => <ReviewItem key={review.id} review={review} />)
      )}

      {showModal && (
        <ReviewModal
          titleId={titleId}
          review={myReview}
          onClose={() => setShowModal(false)}
          onSaved={handleSaved}
        />
      )}

      {toast && <Toast toast={toast} onClose={() => setToast(null)} />}
    </section>
  );
}

