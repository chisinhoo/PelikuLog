import { useState } from "react";
import api, { errorMessage } from "../services/api";
import Modal from "./Modal";
import Avatar from "./Avatar";
import AvatarCropper from "./AvatarCropper";
import ChangePassword from "./ChangePassword";
import { readImageFile } from "../utils/image";

const TABS = [
  { value: "profile", label: "Profile" },
  { value: "picture", label: "Picture" },
  { value: "password", label: "Password" }
];

// The Edit profile window, with a tab for each part.
// showBio: false for the admin, who has no public profile
export default function EditProfileModal({ profile, onClose, onSaved, showBio = true }) {
  const [tab, setTab] = useState("profile");
  const [form, setForm] = useState({
    username: profile.username,
    display_name: profile.display_name || profile.username,
    bio: profile.bio || "",
    avatar_url: profile.avatar_url || null
  });
  const [cropping, setCropping] = useState(null); // the photo being cropped
  const [error, setError] = useState("");
  const [saving, setSaving] = useState(false);

  // Opens the picked photo in the cropper
  async function handlePicture(event) {
    const file = event.target.files[0];
    event.target.value = "";
    if (!file) return;

    try {
      setError("");
      setCropping(await readImageFile(file));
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
      {/* TABS */}
      <div className="mb-5 flex gap-6 border-b border-line text-sm">
        {TABS.map((item) => (
          <button
            key={item.value}
            type="button"
            onClick={() => setTab(item.value)}
            className={`-mb-px border-b-2 pb-2.5 font-medium transition-colors ${
              tab === item.value ? "border-garnet text-snow" : "border-transparent text-muted hover:text-snow"
            }`}
          >
            {item.label}
          </button>
        ))}
      </div>

      {tab === "password" && <ChangePassword />}

      <form onSubmit={handleSave} className={tab === "password" ? "hidden" : "space-y-4"}>
        {tab === "profile" && (
          <>
            <div>
              <label className="label" htmlFor="username">Username</label>
              <div className="relative">
                <span className="absolute left-3 top-1/2 -translate-y-1/2 text-muted">@</span>
                <input
                  id="username"
                  value={form.username}
                  onChange={(e) => setForm({ ...form, username: e.target.value.replace(/\s/g, "") })}
                  minLength={3}
                  maxLength={30}
                  pattern="[A-Za-z0-9_]{3,30}"
                  title="3 to 30 letters, numbers or _"
                  required
                  className="input pl-7"
                />
              </div>
              <p className="mt-1 text-xs text-muted">Your profile link: /u/{form.username || "username"}</p>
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
          </>
        )}

        {tab === "picture" && cropping && (
          <AvatarCropper
            src={cropping}
            onCancel={() => setCropping(null)}
            onDone={(picture) => {
              setForm({ ...form, avatar_url: picture });
              setCropping(null);
            }}
          />
        )}

        {tab === "picture" && !cropping && (
          <div className="flex items-center gap-5">
            <Avatar
              name={form.display_name || profile.username}
              src={form.avatar_url}
              size="h-24 w-24 text-4xl"
            />
            <div className="flex w-44 flex-col gap-2">
              <label className="btn-secondary cursor-pointer text-center">
                Upload picture
                <input type="file" accept="image/*" onChange={handlePicture} className="hidden" />
              </label>
              {form.avatar_url && (
                <button
                  type="button"
                  onClick={() => setForm({ ...form, avatar_url: null })}
                  className="btn-secondary text-danger hover:border-danger"
                >
                  Remove picture
                </button>
              )}
            </div>
          </div>
        )}

        {error && <p className="text-sm text-danger">{error}</p>}

        {!cropping && (
          <div className="flex justify-end gap-3 pt-2">
            <button type="button" onClick={onClose} className="btn-secondary">Cancel</button>
            <button type="submit" disabled={saving} className="btn-primary">
              {saving ? "Saving..." : "Save profile"}
            </button>
          </div>
        )}
      </form>
    </Modal>
  );
}
