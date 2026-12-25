import { useEffect, useRef, useState, type FormEvent } from "react";
import { AlertCircle, CheckCircle2, LoaderCircle } from "lucide-react";
import { getUserFacingErrorMessage } from "./error-messages";
import {
  inspectPasswordRecovery,
  updateRecoveredPassword,
  type PasswordRecoveryContext,
} from "./supabase-password-recovery";

type ResetStatus = "checking" | "ready" | "saving" | "success" | "error";

export function PasswordResetPage({
  portalName,
  signInHref,
}: {
  portalName: string;
  signInHref: string;
}) {
  const [status, setStatus] = useState<ResetStatus>("checking");
  const [recovery, setRecovery] = useState<PasswordRecoveryContext | null>(null);
  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [error, setError] = useState<string | null>(null);
  const callbackParams = useRef<{ hash: string; search: string } | null>(null);

  useEffect(() => {
    let active = true;
    if (!callbackParams.current) {
      callbackParams.current = {
        hash: window.location.hash,
        search: window.location.search,
      };
    }
    const { hash, search } = callbackParams.current;
    inspectPasswordRecovery(hash, search)
      .then((context) => {
        if (!active) return;
        setRecovery(context);
        setStatus("ready");
      })
      .catch((cause: unknown) => {
        if (!active) return;
        setError(
          getUserFacingErrorMessage(
            cause,
            0,
            "This password reset link is invalid or has expired. Request a new one and try again.",
          ),
        );
        setStatus("error");
      });
    return () => {
      active = false;
    };
  }, []);

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError(null);
    if (password.length < 8) {
      setError("Choose a password with at least 8 characters.");
      return;
    }
    if (password !== confirmPassword) {
      setError("The passwords do not match.");
      return;
    }
    if (!recovery) {
      setStatus("error");
      setError("The password reset session is unavailable. Request a new reset link.");
      return;
    }

    setStatus("saving");
    try {
      await updateRecoveredPassword(recovery.accessToken, password);
      setRecovery(null);
      setPassword("");
      setConfirmPassword("");
      setStatus("success");
    } catch (cause: unknown) {
      setError(
        getUserFacingErrorMessage(
          cause,
          0,
          "We couldn't update your password. Request a new reset link and try again.",
        ),
      );
      setStatus("ready");
    }
  }

  return (
    <main className="auth-screen">
      <section className="auth-image" aria-label="TechBridge learners">
        <img src="/hero-5.webp" alt="" />
      </section>
      <section className="auth-form-section">
        <div className="auth-content">
          <img className="auth-brand-logo" src="/techbridge-logo.png" alt="TechBridge Skills Hub" />
          {status === "checking" && (
            <>
              <div className="mx-auto mb-4 w-fit">
                <LoaderCircle className="h-8 w-8 animate-spin text-primary" aria-hidden="true" />
              </div>
              <h1>Checking reset link</h1>
              <p className="auth-subtitle" role="status">
                Please wait while we validate your secure link.
              </p>
            </>
          )}

          {status === "ready" || status === "saving" ? (
            <>
              <h1>Choose a new password</h1>
              <p className="auth-subtitle">
                {recovery?.email
                  ? `Set a new password for ${recovery.email}.`
                  : `Set a new password for your ${portalName} account.`}
              </p>
              <form className="auth-form" onSubmit={handleSubmit}>
                <div className="auth-input-group">
                  <label htmlFor="reset-new-password">New password</label>
                  <input
                    id="reset-new-password"
                    type="password"
                    value={password}
                    onChange={(event) => setPassword(event.target.value)}
                    autoComplete="new-password"
                    minLength={8}
                    required
                  />
                </div>
                <div className="auth-input-group">
                  <label htmlFor="reset-confirm-password">Confirm new password</label>
                  <input
                    id="reset-confirm-password"
                    type="password"
                    value={confirmPassword}
                    onChange={(event) => setConfirmPassword(event.target.value)}
                    autoComplete="new-password"
                    minLength={8}
                    required
                  />
                </div>
                {error && (
                  <div className="auth-error" role="alert">
                    <AlertCircle aria-hidden="true" />
                    <span>{error}</span>
                  </div>
                )}
                <button className="auth-submit" type="submit" disabled={status === "saving"}>
                  {status === "saving" ? "Updating password..." : "Update password"}
                </button>
                <a
                  href={signInHref}
                  className="self-center text-sm font-semibold text-emerald-800 hover:underline"
                >
                  Back to sign in or request another reset link
                </a>
              </form>
            </>
          ) : null}

          {status === "success" && (
            <>
              <div className="mx-auto mb-4 w-fit text-emerald-700">
                <CheckCircle2 className="h-9 w-9" aria-hidden="true" />
              </div>
              <h1>Password updated</h1>
              <p className="auth-subtitle" role="status">
                Your password has been changed. Sign in with your new password.
              </p>
              <a
                href={signInHref}
                className="auth-submit flex items-center justify-center no-underline"
              >
                Return to sign in
              </a>
            </>
          )}

          {status === "error" && (
            <>
              <div className="mx-auto mb-4 w-fit text-destructive">
                <AlertCircle className="h-9 w-9" aria-hidden="true" />
              </div>
              <h1>Reset link unavailable</h1>
              <p className="auth-subtitle" role="alert">
                {error}
              </p>
              <a
                href={signInHref}
                className="auth-submit flex items-center justify-center no-underline"
              >
                Return to sign in
              </a>
            </>
          )}
        </div>
      </section>
    </main>
  );
}
