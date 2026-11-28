import { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import AuthShell from "../components/AuthShell";
import { useAuth } from "../context/AuthContext";
import { errorMessage } from "../services/api";

export default function RegisterPage() {
  const { register } = useAuth();
  const navigate = useNavigate();

  const [form, setForm] = useState({
    username: "",
    email: "",
    password: "",
    confirm: ""
  });
  const [error, setError] = useState("");
  const [saving, setSaving] = useState(false);

  const passwordsMismatch = form.confirm !== "" && form.password !== form.confirm;

  function handleChange(event) {
    const { name, value } = event.target;
    setForm((previous) => ({ ...previous, [name]: value }));
  }

  async function handleSubmit(event) {
    event.preventDefault();

    if (passwordsMismatch) {
      return;
    }

    try {
      setSaving(true);
      setError("");
      await register({
        username: form.username,
        email: form.email,
        password: form.password
      });
      navigate("/");
    } catch (err) {
      setError(errorMessage(err, "Unable to create your account."));
    } finally {
      setSaving(false);
    }
  }

  return (
    <AuthShell title="Create account">
      <form onSubmit={handleSubmit} className="space-y-4">
        <div>
          <label className="label" htmlFor="username">Username</label>
          <input
            id="username"
            name="username"
            value={form.username}
            onChange={handleChange}
            required
            className="input"
          />
        </div>

        <div>
          <label className="label" htmlFor="email">Email</label>
          <input
            id="email"
            name="email"
            type="email"
            value={form.email}
            onChange={handleChange}
            required
            className="input"
          />
        </div>

        <div>
          <label className="label" htmlFor="password">Password</label>
          <input
            id="password"
            name="password"
            type="password"
            minLength={8}
            value={form.password}
            onChange={handleChange}
            required
            className="input"
          />
        </div>

        <div>
          <label className="label" htmlFor="confirm">Confirm password</label>
          <input
            id="confirm"
            name="confirm"
            type="password"
            value={form.confirm}
            onChange={handleChange}
            required
            className={`input ${passwordsMismatch ? "input-error" : ""}`}
          />
          {passwordsMismatch && (
            <p className="mt-1 text-sm text-danger">
              Passwords don't match. Check both fields and try again.
            </p>
          )}
        </div>

        {error && <p className="text-sm text-danger">{error}</p>}

        <button type="submit" disabled={saving} className="btn-primary w-full">
          {saving ? "Creating account..." : "Create account"}
        </button>

        <p className="text-sm text-muted">
          Already have an account?{" "}
          <Link to="/login" className="text-snow underline">Log in</Link>
        </p>
      </form>
    </AuthShell>
  );
}
