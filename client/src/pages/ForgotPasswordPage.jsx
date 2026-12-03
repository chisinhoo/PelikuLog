import { useState } from "react";
import { Link } from "react-router-dom";
import AuthShell from "../components/AuthShell";
import api, { errorMessage } from "../services/api";

// Asks for an email and sends a link to reset the password
export default function ForgotPasswordPage() {
  const [email, setEmail] = useState("");
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");
  const [sending, setSending] = useState(false);

  async function handleSubmit(event) {
    event.preventDefault();

    try {
      setSending(true);
      setError("");
      const response = await api.post("/auth/forgot", { email });
      setMessage(response.data.message);
    } catch (err) {
      setError(errorMessage(err, "Unable to send the email."));
    } finally {
      setSending(false);
    }
  }

  return (
    <AuthShell title="Forgot your password?" subtitle="Enter your email and we'll send you a link to choose a new one.">
      {message ? (
        <div className="space-y-5">
          <p className="rounded-lg border border-line bg-surface p-4 text-[14px] leading-6">{message}</p>
          <p className="text-[12.5px] text-muted">Check your spam folder too.</p>
          <Link to="/login" className="btn-secondary block text-center">Back to log in</Link>
        </div>
      ) : (
        <form onSubmit={handleSubmit} className="space-y-5">
          <div>
            <label className="mb-1.5 block text-[12.5px] font-medium" htmlFor="email">Email</label>
            <input
              id="email"
              type="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              required
              className="input h-11 text-[14px]"
            />
          </div>

          {error && <p role="alert" className="text-sm text-danger">{error}</p>}

          <button type="submit" disabled={sending} className="btn-primary h-11 w-full text-[14px] font-semibold">
            {sending ? "Sending..." : "Send reset link"}
          </button>

          <p className="text-center text-[12.5px] text-muted">
            Remembered it? <Link to="/login" className="font-semibold text-snow hover:underline">Log in</Link>
          </p>
        </form>
      )}
    </AuthShell>
  );
}
