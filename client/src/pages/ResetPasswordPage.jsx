import { useState } from "react";
import { Link, useSearchParams } from "react-router-dom";
import AuthShell from "../components/AuthShell";
import PasswordInput from "../components/PasswordInput";
import api, { errorMessage } from "../services/api";

// Opened from the reset email (/reset-password?token=...): choose a new password
export default function ResetPasswordPage() {
  const [searchParams] = useSearchParams();
  const token = searchParams.get("token") || "";

  const [form, setForm] = useState({ password: "", confirm: "" });
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");
  const [saving, setSaving] = useState(false);

  async function handleSubmit(event) {
    event.preventDefault();

    if (form.password !== form.confirm) {
      setError("The passwords don't match.");
      return;
    }

    try {
      setSaving(true);
      setError("");
      const response = await api.post("/auth/reset", { token, password: form.password });
      setMessage(response.data.message);
    } catch (err) {
      setError(errorMessage(err, "Unable to reset your password."));
    } finally {
      setSaving(false);
    }
  }

  if (!token) {
    return (
      <AuthShell title="Link missing" subtitle="Open the link from your email, or ask for a new one.">
        <Link to="/forgot-password" className="btn-primary block text-center">Get a new link</Link>
      </AuthShell>
    );
  }

  return (
    <AuthShell title="Choose a new password" subtitle="Use at least 8 characters.">
      {message ? (
        <div className="space-y-5">
          <p className="rounded-lg border border-line bg-surface p-4 text-[14px] leading-6">{message}</p>
          <Link to="/login" className="btn-primary block text-center">Log in</Link>
        </div>
      ) : (
        <form onSubmit={handleSubmit} className="space-y-5">
          <div>
            <label className="mb-1.5 block text-[12.5px] font-medium" htmlFor="password">New password</label>
            <PasswordInput
              id="password"
              value={form.password}
              onChange={(e) => setForm({ ...form, password: e.target.value })}
              minLength={8}
              autoComplete="new-password"
              required
              className="h-11 text-[14px]"
            />
          </div>

          <div>
            <label className="mb-1.5 block text-[12.5px] font-medium" htmlFor="confirm">Confirm new password</label>
            <PasswordInput
              id="confirm"
              value={form.confirm}
              onChange={(e) => setForm({ ...form, confirm: e.target.value })}
              autoComplete="new-password"
              required
              className="h-11 text-[14px]"
            />
          </div>

          {error && (
            <p role="alert" className="text-sm text-danger">
              {error}{" "}
              {error.includes("expired") && (
                <Link to="/forgot-password" className="font-semibold underline">Get a new link</Link>
              )}
            </p>
          )}

          <button type="submit" disabled={saving} className="btn-primary h-11 w-full text-[14px] font-semibold">
            {saving ? "Saving..." : "Save new password"}
          </button>
        </form>
      )}
    </AuthShell>
  );
}
