import { useState } from "react";
import api, { errorMessage } from "../services/api";
import Modal from "./Modal";
import StarRating from "./StarRating";
import ConfirmModal from "./ConfirmModal";

// Write a new review, or edit / delete your existing one
// logRating: the stars from your log of this title, used to start a new review
export default function ReviewModal({ titleId, review, logRating, onClose, onSaved }) {
  const [form, setForm] = useState({
    rating: review ? Number(review.rating) : Number(logRating) || 0,
    body: review ? review.body : "",
    has_spoilers: review ? Boolean(review.has_spoilers) : false
  });
  const [error, setError] = useState("");
  const [saving, setSaving] = useState(false);
  const [confirmDelete, setConfirmDelete] = useState(false);

  async function handleSave(event) {
    event.preventDefault();

    if (!form.rating) {
      setError("Pick a star rating.");
      return;
    }

    try {
      setSaving(true);
      setError("");

      if (review) {
        await api.put(`/reviews/${review.id}`, form);
        onSaved("Your review was updated.");
      } else {
        await api.post("/reviews", { ...form, title_id: titleId });
        onSaved("Your review was posted.");
      }
    } catch (err) {
      setError(errorMessage(err, "Unable to save your review."));
    } finally {
      setSaving(false);
    }
  }

  async function handleDelete() {
    try {
      await api.delete(`/reviews/${review.id}`);
      onSaved("Your review was deleted.");
    } catch (err) {
      setError(errorMessage(err, "Unable to delete your review."));
      setConfirmDelete(false);
    }
  }

  return (
    <>
      <Modal title={review ? "Edit your review" : "Write a review"} onClose={onClose}>
        <form onSubmit={handleSave} className="space-y-4">
          <div>
            <span className="label">Your rating</span>
            <StarRating
              value={form.rating}
              onChange={(rating) => setForm({ ...form, rating })}
              size="text-3xl"
            />
          </div>

          <div>
            <label className="label" htmlFor="body">Your review</label>
            <textarea
              id="body"
              rows="5"
              value={form.body}
              onChange={(e) => setForm({ ...form, body: e.target.value })}
              placeholder="What stayed with you?"
              required
              className="input"
            />
          </div>

          <label className="flex items-center gap-2 text-sm">
            <input
              type="checkbox"
              checked={form.has_spoilers}
              onChange={(e) => setForm({ ...form, has_spoilers: e.target.checked })}
            />
            This review contains spoilers
          </label>

          {error && <p className="text-sm text-danger">{error}</p>}

          <div className="flex items-center justify-between pt-2">
            {review ? (
              <button type="button" onClick={() => setConfirmDelete(true)} className="btn-danger">
                Delete review
              </button>
            ) : (
              <span />
            )}

            <div className="flex gap-3">
              <button type="button" onClick={onClose} className="btn-secondary">Cancel</button>
              <button type="submit" disabled={saving} className="btn-primary">
                {saving ? "Saving..." : "Save review"}
              </button>
            </div>
          </div>
        </form>
      </Modal>

      {confirmDelete && (
        <ConfirmModal
          title="Delete your review?"
          message="Your review, with its likes and comments, will be deleted. This cannot be undone."
          confirmText="Delete review"
          onConfirm={handleDelete}
          onClose={() => setConfirmDelete(false)}
        />
      )}
    </>
  );
}
