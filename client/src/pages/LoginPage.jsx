import { useState } from "react";
import { Link, useLocation, useNavigate } from "react-router-dom";
import AuthShell from "../components/AuthShell";
import PasswordInput from "../components/PasswordInput";
import GoogleButton from "../components/GoogleButton";
import { useAuth } from "../context/AuthContext";
import { errorMessage } from "../services/api";

// Shared sizes for the Log in and Create account forms
const LABEL = "mb-1.5 block text-[12.5px] font-medium";
const FIELD = "h-11 text-[14px]";

export default function LoginPage() {
  const { login, loginWithGoogle } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();

  const [form, setForm] = useState({ email: "", password: "" });
  const [remember, setRemember] = useState(false);
  const [error, setError] = useState("");
  const [saving, setSaving] = useState(false);

  function handleChange(event) {
    const { name, value } = event.target;
    setForm((previous) => ({ ...previous, [name]: value }));
  }

  async function handleSubmit(event) {
    event.preventDefault();

    try {
      setSaving(true);
      setError("");
      const loggedIn = await login(form.email, form.password, remember);
      navigate(loggedIn.role === "admin" ? "/admin" : location.state?.from || "/");
    } catch (err) {
      setError(errorMessage(err, "Unable to log in."));
    } finally {
      setSaving(false);
    }
  }

  async function handleGoogle(credential) {
    try {
      setError("");
      const loggedIn = await loginWithGoogle(credential, remember, "login");
      navigate(loggedIn.role === "admin" ? "/admin" : location.state?.from || "/");
    } catch (err) {
      setError(errorMessage(err, "Unable to sign in with Google."));
    }
  }

  return (
    <AuthShell title="Welcome back." subtitle="Log in to continue your film and series journey.">
      <form onSubmit={handleSubmit} className="space-y-5">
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
            value={form.password}
            onChange={handleChange}
            required
            className={FIELD}
          />
          <div className="mt-2 flex items-center justify-between">
            <label className="flex cursor-pointer items-center gap-2 text-[12px] text-muted">
              <input
                type="checkbox"
                checked={remember}
                onChange={(e) => setRemember(e.target.checked)}
                className="accent-garnet"
              />
              Remember me
            </label>
            <Link to="/forgot-password" className="text-[12px] text-muted hover:text-snow hover:underline">
              Forgot password?
            </Link>
          </div>
        </div>

        {error && <p role="alert" className="text-sm text-danger">{error}</p>}

        <button type="submit" disabled={saving} className="btn-primary h-11 w-full text-[14px] font-semibold">
          {saving ? "Logging in..." : "Log in"}
        </button>

        <GoogleButton text="signin_with" onCredential={handleGoogle} />

        <p className="text-center text-[12.5px] text-muted">
          New to PelikuLog?{" "}
          <Link to="/register" className="font-semibold text-snow hover:underline">Create an account</Link>
        </p>
      </form>
    </AuthShell>
  );
}
