import { useState } from "react";
import api, { errorMessage } from "../services/api";
import Modal from "./Modal";
import StarRating from "./StarRating";

// Write a new review, or edit / delete your existing one
export default function ReviewModal({ titleId, review, onClose, onSaved }) {
  const [form, setForm] = useState({
    rating: review ? Number(review.rating) : 0,
    body: review ? review.body : "",
    has_spoilers: review ? Boolean(review.has_spoilers) : false
  });
  const [error, setError] = useState("");
  const [saving, setSaving] = useState(false);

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
      } else {
        await api.post("/reviews", { ...form, title_id: titleId });
      }

      onSaved();
    } catch (err) {
      setError(errorMessage(err, "Unable to save your review."));
    } finally {
      setSaving(false);
    }
  }

  async function handleDelete() {
    if (!window.confirm("Delete your review?")) {
      return;
    }

    try {
      await api.delete(`/reviews/${review.id}`);
      onSaved();
    } catch (err) {
      setError(errorMessage(err, "Unable to delete your review."));
    }
  }

  return (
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
            <button type="button" onClick={handleDelete} className="btn-danger">Delete review</button>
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
  );
}
