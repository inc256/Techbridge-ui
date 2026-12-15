import { useRouter } from "@tanstack/react-router";
import { AlertCircle } from "lucide-react";
import { useState } from "react";
import { register } from "@/lib/api";
import { useAuth } from "@/lib/auth";
import { getUserFacingErrorMessage } from "../../../error-messages";

export function TutorAuthPage() {
  const router = useRouter();
  const { login, setUser } = useAuth();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [firstName, setFirstName] = useState("");
  const [secondName, setSecondName] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);
  const [rememberMe, setRememberMe] = useState(true);
  const [isRegistering, setIsRegistering] = useState(false);

  async function handleSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError(null);
    setNotice(null);
    setLoading(true);
    
    try {
      if (!email.trim() || !password || (isRegistering && (!firstName.trim() || !secondName.trim()))) {
        setError(isRegistering ? "Please complete all required fields." : "Please enter both email and password.");
        return;
      }

      if (isRegistering) {
        const registration = await register({
          email: email.trim(),
          password,
          first_name: firstName,
          second_name: secondName,
        });
        if (!registration?.user) throw new Error("The authentication service did not return a registered user.");
        setNotice(registration.access_token
          ? "Tutor account created. You can now sign in."
          : "Tutor sign-up received. Confirm your email, then sign in here.");
        setPassword("");
        setIsRegistering(false);
        return;
      }

      await login(email.trim(), password, rememberMe);
      await router.navigate({ to: "/tutor/dashboard" });
    } catch (err: unknown) {
      const errorMessage = formatAuthError(err);
      const status = typeof err === "object" && err !== null && "status" in err && typeof err.status === "number"
        ? err.status
        : 0;
      console.error(isRegistering ? "Registration error:" : "Login error:", errorMessage);
      setError(
        getUserFacingErrorMessage(
          errorMessage,
          status,
          isRegistering
            ? "We couldn't create your account. Please try again."
            : "We couldn't sign you in. Check your details and try again.",
        ),
      );
    } finally {
      setLoading(false);
    }
  }

  function formatAuthError(error: unknown) {
    const value = error instanceof Error ? error.message : error;
    if (typeof value === "string") {
      try {
        return formatAuthError(JSON.parse(value));
      } catch {
        return value;
      }
    }
    if (error && typeof error === "object") {
      const values = Object.entries(error as Record<string, unknown>).flatMap(([field, value]) => {
        const message = Array.isArray(value) ? value.join(", ") : String(value);
        return `${field}: ${message}`;
      });
      return values.join("; ") || "We couldn't create your account. Please try again.";
    }
    return "Unable to create your account. Please try again.";
  }

  return (
    <main className="auth-screen">
      <section className="auth-image" aria-label="Students working together">
        <img src="/hero-5.webp" alt="Students working together" />
      </section>

      <section className="auth-form-section">
        <div className="auth-content">
          <h1>{isRegistering ? "Join For Success" : "Tutor Sign In"}</h1>
          <p className="auth-subtitle">
            {isRegistering
              ? "Create a Tutor account to access your courses."
              : "Use your Tutor account to access your courses."}
          </p>

          <div className="auth-toggle" role="tablist" aria-label="Choose an account action">
            <button
              type="button"
              role="tab"
              aria-selected={!isRegistering}
              className={!isRegistering ? "active" : ""}
              onClick={() => {
                setIsRegistering(false);
                setError(null);
                setNotice(null);
              }}
            >
              Log In
            </button>
            <button
              type="button"
              role="tab"
              aria-selected={isRegistering}
              className={isRegistering ? "active" : ""}
              onClick={() => {
                setIsRegistering(true);
                setError(null);
                setNotice(null);
              }}
            >
              Sign Up
            </button>
          </div>

          <form className="auth-form" onSubmit={handleSubmit}>
            {isRegistering && (
              <div className="auth-input-group">
                <label htmlFor="auth-first-name">First Name</label>
                <input
                  id="auth-first-name"
                  type="text"
                  value={firstName}
                  onChange={(event) => setFirstName(event.target.value)}
                  placeholder="John"
                  autoComplete="given-name"
                  required
                />
              </div>
            )}

            {isRegistering && (
              <div className="auth-input-group">
                <label htmlFor="auth-second-name">Second Name</label>
                <input
                  id="auth-second-name"
                  type="text"
                  value={secondName}
                  onChange={(event) => setSecondName(event.target.value)}
                  placeholder="Doe"
                  autoComplete="family-name"
                  required
                />
              </div>
            )}

            <div className="auth-input-group">
              <label htmlFor="auth-email">Email</label>
              <input
                id="auth-email"
                type="email"
                value={email}
                onChange={(event) => setEmail(event.target.value)}
                placeholder="you@example.com"
                autoComplete="email"
                required
              />
            </div>

            <div className="auth-input-group">
              <label htmlFor="auth-password">Password</label>
              <input
                id="auth-password"
                type="password"
                value={password}
                onChange={(event) => setPassword(event.target.value)}
                placeholder="••••••••••"
                autoComplete={isRegistering ? "new-password" : "current-password"}
                required
              />
            </div>

            {notice && <div className="auth-success" role="status">{notice}</div>}

            {error && (
              <div className="auth-error" role="alert">
                <AlertCircle aria-hidden="true" />
                <span>{error}</span>
              </div>
            )}

            <button className="auth-submit" type="submit" disabled={loading}>
              {loading ? "Please wait..." : isRegistering ? "Sign Up" : "Log In"}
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
                  checked={rememberMe}
                  onChange={(event) => setRememberMe(event.target.checked)}
                />
                Remember Me
              </label>
            </div>

            <div className="auth-divider">
              <span>{isRegistering ? "Or sign up with" : "Or sign in with"}</span>
            </div>

            <div className="auth-social-buttons">
              <button className="auth-social-button" type="button" aria-label="Continue with Google">
                <img src="/google-color-svgrepo-com.svg" alt="" aria-hidden="true" />
              </button>
              <button className="auth-social-button" type="button" aria-label="Continue with Apple">
                <img src="/apple-svgrepo-com.svg" alt="" aria-hidden="true" />
              </button>
            </div>

            <p className="auth-terms">
              {isRegistering ? "By signing up, you agree to the " : "By continuing, you agree to the "}
              <a href="#">Terms of Service</a> and{" "}
              <a href="#">Privacy Policy</a>
            </p>
          </form>
        </div>
      </section>
    </main>
  );
}