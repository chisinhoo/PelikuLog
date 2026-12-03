import { useState } from "react";
import { Link } from "react-router-dom";
import api, { errorMessage } from "../services/api";
import PasswordInput from "./PasswordInput";

// The Password tab of Edit profile: current password, then the new one twice
export default function ChangePassword() {
  const [form, setForm] = useState({ current: "", next: "", confirm: "" });
  const [message, setMessage] = useState(null); // { text, error }
  const [saving, setSaving] = useState(false);

  async function handleSubmit(event) {
    event.preventDefault();

    if (form.next !== form.confirm) {
      setMessage({ text: "The new passwords don't match.", error: true });
      return;
    }

    try {
      setSaving(true);
      setMessage(null);
      const response = await api.put("/users/me/password", {
        current_password: form.current,
        new_password: form.next
      });
      setForm({ current: "", next: "", confirm: "" });
      setMessage({ text: response.data.message });
    } catch (err) {
      setMessage({ text: errorMessage(err, "Unable to change your password."), error: true });
    } finally {
      setSaving(false);
    }
  }

  return (
    <form onSubmit={handleSubmit} className="space-y-4">
      <div>
        <label className="label" htmlFor="current_password">Current password</label>
        <PasswordInput
          id="current_password"
          value={form.current}
          onChange={(e) => setForm({ ...form, current: e.target.value })}
          autoComplete="current-password"
          required
        />
        <Link to="/forgot-password" className="mt-1 inline-block text-xs text-muted hover:text-snow hover:underline">
          Forgot your current password?
        </Link>
      </div>

      <div>
        <label className="label" htmlFor="new_password">New password</label>
        <PasswordInput
          id="new_password"
          value={form.next}
          onChange={(e) => setForm({ ...form, next: e.target.value })}
          autoComplete="new-password"
          minLength={8}
          required
        />
        <p className="mt-1 text-xs text-muted">At least 8 characters.</p>
      </div>

      <div>
        <label className="label" htmlFor="confirm_password">Confirm new password</label>
        <PasswordInput
          id="confirm_password"
          value={form.confirm}
          onChange={(e) => setForm({ ...form, confirm: e.target.value })}
          autoComplete="new-password"
          required
        />
      </div>

      {message && (
        <p className={`text-sm ${message.error ? "text-danger" : "text-lavender"}`}>{message.text}</p>
      )}

      <div className="flex justify-end pt-2">
        <button type="submit" disabled={saving} className="btn-primary">
          {saving ? "Changing..." : "Change password"}
        </button>
      </div>
    </form>
  );
}
