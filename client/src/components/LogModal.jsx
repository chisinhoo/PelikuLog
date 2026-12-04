import { useState } from "react";
import api, { errorMessage } from "../services/api";
import Modal from "./Modal";
import StarRating from "./StarRating";
import ConfirmModal from "./ConfirmModal";
import { useLikes } from "../context/LikesContext";
import { STATUSES, today } from "../utils/format";
import { announceChange } from "../utils/events";

// Add a title to the diary, or edit an existing diary entry.
// onSaved(message) is called with a short message for a notification.
export default function LogModal({ titleId, titleName, entry, onClose, onSaved }) {
  const { setLiked } = useLikes();
  const [form, setForm] = useState({
    status: entry ? entry.status : "completed",
    rating: entry && entry.rating ? Number(entry.rating) : 0,
    watched_on: entry ? entry.watched_on || "" : today()
  });
  const [error, setError] = useState("");
  const [saving, setSaving] = useState(false);
  const [confirmRemove, setConfirmRemove] = useState(false);

  function handleChange(event) {
    const { name, value } = event.target;
    setForm((previous) => ({ ...previous, [name]: value }));
  }

  async function handleSave(event) {
    event.preventDefault();

    const data = {
      status: form.status,
      rating: form.rating || null,
      watched_on: form.watched_on || null
    };

    try {
      setSaving(true);
      setError("");

      if (entry) {
        await api.put(`/diary/${entry.id}`, data);
        onSaved("Your log was updated.");
      } else {
        await api.post("/diary", { ...data, title_id: titleId });
        onSaved(`${titleName} was saved to your diary.`);
      }
      announceChange();
    } catch (err) {
      setError(errorMessage(err, "Unable to save."));
    } finally {
      setSaving(false);
    }
  }

  async function handleRemove() {
    try {
      await api.delete(`/diary/${entry.id}`);
      setLiked(titleId, false);
      onSaved(`${titleName} was removed from your diary.`);
      announceChange();
    } catch (err) {
      setError(errorMessage(err, "Unable to remove."));
      setConfirmRemove(false);
    }
  }

  return (
    <>
      <Modal title={entry ? `Edit log: ${titleName}` : `Log ${titleName}`} onClose={onClose}>
        <form onSubmit={handleSave} className="space-y-4">
          <div>
            <label className="label" htmlFor="status">Status</label>
            <select id="status" name="status" value={form.status} onChange={handleChange} className="input">
              {STATUSES.map((status) => (
                <option key={status.value} value={status.value}>{status.label}</option>
              ))}
            </select>
          </div>

          <div>
            <span className="label">Your rating</span>
            <div className="flex items-center gap-3">
              <StarRating
                value={form.rating}
                onChange={(rating) => setForm({ ...form, rating })}
                size="text-3xl"
              />
              {form.rating > 0 && (
                <button type="button" onClick={() => setForm({ ...form, rating: 0 })} className="btn-text text-muted">
                  Clear
                </button>
              )}
            </div>
          </div>

          <div>
            <label className="label" htmlFor="watched_on">Watched on</label>
            <input
              id="watched_on"
              name="watched_on"
              type="date"
              value={form.watched_on}
              onChange={handleChange}
              className="input [color-scheme:dark]"
            />
          </div>

          {error && <p className="text-sm text-danger">{error}</p>}

          <div className="flex items-center justify-between pt-2">
            {entry ? (
              <button type="button" onClick={() => setConfirmRemove(true)} className="btn-text text-danger">
                Remove from diary
              </button>
            ) : (
              <span />
            )}

            <div className="flex gap-3">
              <button type="button" onClick={onClose} className="btn-secondary">Cancel</button>
              <button type="submit" disabled={saving} className="btn-primary">
                {saving ? "Saving..." : "Save"}
              </button>
            </div>
          </div>
        </form>
      </Modal>

      {confirmRemove && (
        <ConfirmModal
          title="Remove from your diary?"
          message={`${titleName} will be removed from your diary, together with your rating, watch date, review and like.`}
          confirmText="Remove"
          onConfirm={handleRemove}
          onClose={() => setConfirmRemove(false)}
        />
      )}
    </>
  );
}
