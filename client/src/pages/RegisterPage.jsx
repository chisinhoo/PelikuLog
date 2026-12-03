import { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import AuthShell from "../components/AuthShell";
import PasswordInput from "../components/PasswordInput";
import GoogleButton from "../components/GoogleButton";
import { useAuth } from "../context/AuthContext";
import { errorMessage } from "../services/api";

// Shared sizes for the Log in and Create account forms
const LABEL = "mb-1.5 block text-[12.5px] font-medium";
const FIELD = "h-11 text-[14px]";

export default function RegisterPage() {
  const { register } = useAuth();
  const navigate = useNavigate();
  const { loginWithGoogle } = useAuth();

  // Signing up with Google logs straight in (the account is made on the server)
  async function handleGoogle(credential) {
    try {
      setError("");
      await loginWithGoogle(credential);
      navigate("/");
    } catch (err) {
      setError(errorMessage(err, "Unable to sign up with Google."));
    }
  }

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
    <AuthShell title="Create account" subtitle="Start logging the films and series you watch.">
      <form onSubmit={handleSubmit} className="space-y-4">
        <div>
          <label className={LABEL} htmlFor="username">Username</label>
          <input
            id="username"
            name="username"
            value={form.username}
            onChange={handleChange}
            required
            className={`input ${FIELD}`}
          />
        </div>

        <div>
          <label className={LABEL} htmlFor="email">Email</label>
          <input
            id="email"
            name="email"
            type="email"
            value={form.email}
            onChange={handleChange}
            required
            className={`input ${FIELD}`}
          />
        </div>

        <div>
          <label className={LABEL} htmlFor="password">Password</label>
          <PasswordInput
            id="password"
            name="password"
            minLength={8}
            value={form.password}
            onChange={handleChange}
            required
            className={FIELD}
          />
          <p className="mt-1.5 text-[11.5px] text-muted">At least 8 characters.</p>
        </div>

        <div>
          <label className={LABEL} htmlFor="confirm">Confirm password</label>
          <PasswordInput
            id="confirm"
            name="confirm"
            value={form.confirm}
            onChange={handleChange}
            required
            className={`${FIELD} ${passwordsMismatch ? "input-error" : ""}`}
          />
          {passwordsMismatch && (
            <p className="mt-1.5 text-[11.5px] text-danger">
              Passwords don't match. Check both fields and try again.
            </p>
          )}
        </div>

        {error && <p role="alert" className="text-sm text-danger">{error}</p>}

        <button type="submit" disabled={saving} className="btn-primary mt-1 h-11 w-full text-[14px] font-semibold">
          {saving ? "Creating account..." : "Create account"}
        </button>

        <GoogleButton text="signup_with" onCredential={handleGoogle} />

        <p className="text-center text-[12.5px] text-muted">
          Already have an account?{" "}
          <Link to="/login" className="font-semibold text-snow hover:underline">Log in</Link>
        </p>
      </form>
    </AuthShell>
  );
}
