import { useState } from "react";
import api, { errorMessage } from "../services/api";
import Modal from "./Modal";
import Avatar from "./Avatar";
import { resizeImage } from "../utils/image";

// showBio: false for the admin, who has no public profile
export default function EditProfileModal({ profile, onClose, onSaved, showBio = true }) {
  const [form, setForm] = useState({
    display_name: profile.display_name || profile.username,
    bio: profile.bio || "",
    avatar_url: profile.avatar_url || null
  });
  const [error, setError] = useState("");
  const [saving, setSaving] = useState(false);

  // Shrinks the picked picture and shows it right away
  async function handlePicture(event) {
    const file = event.target.files[0];
    event.target.value = "";
    if (!file) return;

    try {
      setError("");
      const picture = await resizeImage(file);
      setForm({ ...form, avatar_url: picture });
    } catch (err) {
      setError(err.message);
    }
  }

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
        <div className="flex items-center gap-4">
          <Avatar
            name={form.display_name || profile.username}
            src={form.avatar_url}
            size="h-20 w-20 text-3xl"
          />
          <div className="flex flex-col items-start gap-2">
            <label className="btn-secondary cursor-pointer">
              Upload picture
              <input type="file" accept="image/*" onChange={handlePicture} className="hidden" />
            </label>
            {form.avatar_url && (
              <button
                type="button"
                onClick={() => setForm({ ...form, avatar_url: null })}
                className="btn-text text-danger"
              >
                Remove picture
              </button>
            )}
          </div>
        </div>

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

        {showBio && (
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
        )}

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
