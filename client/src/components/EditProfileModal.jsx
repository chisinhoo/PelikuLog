import { useState } from "react";
import api, { errorMessage } from "../services/api";
import Modal from "./Modal";

export default function EditProfileModal({ profile, onClose, onSaved }) {
  const [form, setForm] = useState({
    display_name: profile.display_name || profile.username,
    bio: profile.bio || ""
  });
  const [error, setError] = useState("");
  const [saving, setSaving] = useState(false);

  async function handleSave(event) {
    event.preventDefault();

    try {
      setSaving(true);
      setError("");
      const response = await api.put("/users/me", form);
      onSaved(response.data);
    } catch (err) {
      setError(errorMessage(err, "Unable to save your profile."));
    } finally {
      setSaving(false);
    }
  }

  return (
    <Modal title="Edit profile" onClose={onClose}>
      <form onSubmit={handleSave} className="space-y-4">
        <div>
          <label className="label" htmlFor="display_name">Display name</label>
          <input
            id="display_name"
            value={form.display_name}
            onChange={(e) => setForm({ ...form, display_name: e.target.value })}
            maxLength={80}
            required
            className="input"
          />
        </div>

        <div>
          <label className="label" htmlFor="bio">Bio</label>
          <textarea
            id="bio"
            rows="4"
            value={form.bio}
            onChange={(e) => setForm({ ...form, bio: e.target.value })}
            maxLength={160}
            className="input"
          />
        </div>

        {error && <p className="text-sm text-danger">{error}</p>}

        <div className="flex justify-end gap-3 pt-2">
          <button type="button" onClick={onClose} className="btn-secondary">Cancel</button>
          <button type="submit" disabled={saving} className="btn-primary">
            {saving ? "Saving..." : "Save profile"}
          </button>
        </div>
      </form>
    </Modal>
  );
}
