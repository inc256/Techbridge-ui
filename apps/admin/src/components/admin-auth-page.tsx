import { useRouter } from "@tanstack/react-router";
import { AlertCircle } from "lucide-react";
import { useState } from "react";
import { login, getCurrentUserRole } from "@/lib/api";
import { getUserFacingErrorMessage } from "../../../error-messages";

const ALLOWED_ROLES = ["admin", "super_admin", "staff"];

export function AdminAuthPage() {
  const router = useRouter();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [keepSignedIn, setKeepSignedIn] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);
  async function handleSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!email.trim() || !password) {
      setError("Please enter your email and password.");
      return;
    }
    setError(null);
    setLoading(true);
    try {
      const session = await login(email.trim(), password, keepSignedIn);

      const role = await getCurrentUserRole(session?.access);

      if (!role) {
        // Could not resolve role at all (endpoint missing / JWT has no claim).
        // Log this during setup so you can pinpoint the fix.
        console.warn("Could not determine user role after login.", session);
        setError("Unable to verify account permissions. Please try again.");
        setLoading(false);
        return;
      }

      if (!ALLOWED_ROLES.includes(role)) {
        setError("This account does not have admin access.");
        setLoading(false);
        return;
      }

      await router.navigate({ to: "/admin/dashboard" });
    } catch (err: unknown) {
      const status = typeof err === "object" && err !== null && "status" in err && typeof err.status === "number"
        ? err.status
        : 0;
      console.error("Admin sign-in failed:", err);
      setError(
        getUserFacingErrorMessage(
          err,
          status,
          "We couldn't sign you in. Check your details and try again.",
        ),
      );
    } finally {
      setLoading(false);
    }
  }

  return (
    <main className="auth-screen">
      <section className="auth-image" aria-label="Administrator sign in">
        <img src="/admin-signup.webp" alt="Administrator sign in" />
      </section>

      <section className="auth-form-section">
        <div className="auth-content">
          <img
            className="auth-brand-logo"
            src="/techbridge-logo.png"
            alt="TechBridge Skills Hub"
          />
          <h1>Admin Sign In</h1>
          <p className="auth-subtitle">
            Sign in to securely access the TechBridge admin portal.
          </p>

          <form className="auth-form" onSubmit={handleSubmit}>
            <div className="auth-input-group">
              <label htmlFor="admin-auth-email">Email</label>
              <input
                id="admin-auth-email"
                type="email"
                value={email}
                onChange={(event) => setEmail(event.target.value)}
                placeholder="admin@techbridgeskills.ug"
                required
                autoComplete="email"
              />
            </div>

            <div className="auth-input-group">
              <label htmlFor="admin-auth-password">Password</label>
              <input
                id="admin-auth-password"
                type="password"
                value={password}
                onChange={(event) => setPassword(event.target.value)}
                placeholder="••••••••••"
                required
                autoComplete="current-password"
              />
            </div>

            {error && (
              <div className="auth-error" role="alert">
                <AlertCircle aria-hidden="true" />
                <span>{error}</span>
              </div>
            )}

            <button className="auth-submit" type="submit" disabled={loading}>
              {loading ? "Please wait..." : "Log In"}
            </button>

            <div className="auth-options">
              <button
                className="auth-forgot"
                type="button"
                onClick={() => setError("Password reset functionality coming soon.")}
              >
                Forgot password?
              </button>
              <label className="auth-remember">
                <input
                  type="checkbox"
                  checked={keepSignedIn}
                  onChange={(event) => setKeepSignedIn(event.target.checked)}
                />
                Remember Me
              </label>
            </div>

          </form>
        </div>
      </section>
    </main>
  );
}