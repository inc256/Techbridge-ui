import { useCallback } from "react";
import { createFileRoute } from "@tanstack/react-router";
import { EmailVerificationPage } from "../../../email-verification-page";
import { verifySignupConfirmation } from "../../../supabase-email-confirmation";

export const Route = createFileRoute("/verify-email")({
  head: () => ({
    meta: [
      { title: "Verify your email — Admin - Techbridge" },
      { name: "description", content: "Confirm your TechBridge Admin signup request." },
    ],
  }),
  component: AdminEmailVerificationRoute,
});

function AdminEmailVerificationRoute() {
  const verify = useCallback(async (hash: string, search: string) => {
    await verifySignupConfirmation(hash, search);
  }, []);

  return (
    <EmailVerificationPage
      portalName="Admin Portal"
      continueHref="/"
      signInHref="/"
      verify={verify}
      verifiedDescription="Your email is confirmed. An existing Admin must approve your request before you can access the Admin Portal."
    />
  );
}
