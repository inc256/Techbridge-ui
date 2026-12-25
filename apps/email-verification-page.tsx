import { useEffect, useRef, useState } from "react";
import { AlertCircle, CheckCircle2, LoaderCircle, MailCheck } from "lucide-react";

type EmailVerificationPageProps = {
  portalName: string;
  continueHref: string;
  signInHref: string;
  verify: (hash: string, search: string) => Promise<void>;
  verifiedDescription?: string;
};

export function EmailVerificationPage({
  portalName,
  continueHref,
  signInHref,
  verify,
  verifiedDescription,
}: EmailVerificationPageProps) {
  const [status, setStatus] = useState<"verifying" | "verified" | "error">("verifying");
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
    verify(hash, search)
      .then(() => {
        if (active) setStatus("verified");
      })
      .catch((cause: unknown) => {
        if (!active) return;
        setError(
          cause instanceof Error
            ? cause.message
            : "This confirmation link is invalid or has expired.",
        );
        setStatus("error");
      });
    return () => {
      active = false;
    };
  }, [verify]);

  return (
    <main className="auth-screen">
      <section className="auth-image" aria-label="TechBridge learners">
        <img src="/hero-5.webp" alt="" />
      </section>
      <section className="auth-form-section">
        <div className="auth-content">
          <div
            className={`mx-auto mb-5 flex h-14 w-14 items-center justify-center rounded-full ${
              status === "error" ? "bg-red-100 text-red-700" : "bg-emerald-100 text-emerald-700"
            }`}
          >
            {status === "verifying" ? (
              <LoaderCircle className="h-7 w-7 animate-spin" aria-hidden="true" />
            ) : status === "verified" ? (
              <CheckCircle2 className="h-7 w-7" aria-hidden="true" />
            ) : (
              <AlertCircle className="h-7 w-7" aria-hidden="true" />
            )}
          </div>
          <h1>
            {status === "verifying"
              ? "Verifying your email"
              : status === "verified"
                ? "Email verified"
                : "Verification link unavailable"}
          </h1>
          <p className="auth-subtitle" role={status === "error" ? "alert" : "status"}>
            {status === "verifying"
              ? "Please wait while we confirm your TechBridge account."
              : status === "verified"
                ? (verifiedDescription ??
                  `Your email is confirmed. Your ${portalName} account is ready.`)
                : error}
          </p>
          {status === "verified" ? (
            <a
              href={continueHref}
              className="auth-submit flex items-center justify-center gap-2 no-underline"
            >
              <MailCheck className="h-4 w-4" aria-hidden="true" />
              Continue to {portalName}
            </a>
          ) : status === "error" ? (
            <a
              href={signInHref}
              className="auth-submit flex items-center justify-center no-underline"
            >
              Return to sign in
            </a>
          ) : null}
        </div>
      </section>
    </main>
  );
}
