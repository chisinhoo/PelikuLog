import { useState } from "react";
import api, { errorMessage } from "../services/api";
import Modal from "./Modal";
import StarRating from "./StarRating";
import { STATUSES, today } from "../utils/format";

// Add a title to the diary, or edit an existing diary entry.
// titleId: which title. entry: the existing entry (or null for a new one).
export default function LogModal({ titleId, titleName, entry, onClose, onSaved }) {
  const [form, setForm] = useState({
    status: entry ? entry.status : "",
    rating: entry && entry.rating ? Number(entry.rating) : 0,
    watched_on: entry ? entry.watched_on || "" : today()
  });
  const [error, setError] = useState("");
  const [saving, setSaving] = useState(false);

  function handleChange(event) {
    const { name, value } = event.target;
    setForm((previous) => ({ ...previous, [name]: value }));
  }

  async function handleSave(event) {
    event.preventDefault();

    if (!form.status) {
      setError("Choose a status before logging this title.");
      return;
    }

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
      } else {
        await api.post("/diary", { ...data, title_id: titleId });
      }

      onSaved();
    } catch (err) {
      setError(errorMessage(err, "Unable to save."));
    } finally {
      setSaving(false);
    }
  }

  async function handleRemove() {
    if (!window.confirm("Remove this title from your diary?")) {
      return;
    }

    try {
      await api.delete(`/diary/${entry.id}`);
      onSaved();
    } catch (err) {
      setError(errorMessage(err, "Unable to remove."));
    }
  }

  return (
    <Modal title={entry ? `Edit log: ${titleName}` : `Log ${titleName}`} onClose={onClose}>
      <form onSubmit={handleSave} className="space-y-4">
        <div>
          <label className="label" htmlFor="status">Status</label>
          <select
            id="status"
            name="status"
            value={form.status}
            onChange={handleChange}
            className={`input ${error && !form.status ? "input-error" : ""}`}
          >
            <option value="">Choose a status</option>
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
            <button type="button" onClick={handleRemove} className="btn-text text-danger">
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
  );
}
