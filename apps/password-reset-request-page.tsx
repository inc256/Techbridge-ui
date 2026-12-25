import { useState, type FormEvent } from "react";
import { AlertCircle, ArrowLeft, MailCheck } from "lucide-react";
import { getUserFacingErrorMessage } from "./error-messages";
import { requestPasswordReset } from "./supabase-password-recovery";

export function PasswordResetRequestPage({
  portalName,
  initialEmail,
  onBack,
}: {
  portalName: string;
  initialEmail: string;
  onBack: () => void;
}) {
  const [email, setEmail] = useState(initialEmail);
  const [sentTo, setSentTo] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  async function sendResetLink() {
    setError(null);
    setLoading(true);
    try {
      await requestPasswordReset(email);
      setSentTo(email.trim());
    } catch (cause: unknown) {
      setError(
        getUserFacingErrorMessage(
          cause,
          0,
          "We couldn't send a password reset email. Please try again.",
        ),
      );
    } finally {
      setLoading(false);
    }
  }

  function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    void sendResetLink();
  }

  return (
    <main className="auth-screen">
      <section className="auth-image" aria-label="TechBridge learners">
        <img src="/hero-5.webp" alt="" />
      </section>
      <section className="auth-form-section">
        <div className="auth-content">
          <img className="auth-brand-logo" src="/techbridge-logo.png" alt="TechBridge Skills Hub" />
          <h1>Reset your password</h1>
          <p className="auth-subtitle">
            Enter your account email and we’ll send a secure password reset link for the{" "}
            {portalName}.
          </p>

          {sentTo ? (
            <div
              className="mb-5 rounded-lg border border-emerald-200 bg-emerald-50 p-4 text-sm text-emerald-800"
              role="status"
            >
              <div className="flex items-start gap-2">
                <MailCheck className="mt-0.5 h-5 w-5 shrink-0" aria-hidden="true" />
                <p>
                  If an account exists for <strong>{sentTo}</strong>, a reset link is on its way.
                  Check your inbox and spam folder.
                </p>
              </div>
              <button
                type="button"
                className="mr-4 mt-3 font-semibold underline disabled:opacity-60"
                onClick={() => void sendResetLink()}
                disabled={loading}
              >
                {loading ? "Sending..." : "Resend reset link"}
              </button>
              <button
                type="button"
                className="mt-3 font-semibold underline"
                onClick={() => {
                  setSentTo(null);
                  setError(null);
                }}
              >
                Use a different email
              </button>
            </div>
          ) : null}

          <form className="auth-form" onSubmit={handleSubmit}>
            {!sentTo && (
              <div className="auth-input-group">
                <label htmlFor="password-reset-email">Email</label>
                <input
                  id="password-reset-email"
                  type="email"
                  value={email}
                  onChange={(event) => setEmail(event.target.value)}
                  placeholder="you@example.com"
                  autoComplete="email"
                  required
                />
              </div>
            )}

            {error && (
              <div className="auth-error" role="alert">
                <AlertCircle aria-hidden="true" />
                <span>{error}</span>
              </div>
            )}

            {!sentTo && (
              <button className="auth-submit" type="submit" disabled={loading}>
                {loading ? "Sending..." : "Send reset link"}
              </button>
            )}
            <button
              type="button"
              className="inline-flex items-center justify-center gap-2 self-center text-sm font-semibold text-emerald-800 hover:underline"
              onClick={onBack}
            >
              <ArrowLeft className="h-4 w-4" aria-hidden="true" />
              Back to sign in
            </button>
          </form>
        </div>
      </section>
    </main>
  );
}
