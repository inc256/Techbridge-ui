import { useCallback } from "react";
import { createFileRoute } from "@tanstack/react-router";
import { EmailVerificationPage } from "../../../email-verification-page";
import { completeSignupEmailConfirmation, getProfile, logout } from "@/lib/api";
import { useAuth } from "@/lib/auth";

export const Route = createFileRoute("/verify-email")({
  head: () => ({
    meta: [
      { title: "Verify your email — Tutor - Techbridge" },
      { name: "description", content: "Confirm your TechBridge Tutor account." },
    ],
  }),
  component: TutorEmailVerificationRoute,
});

function TutorEmailVerificationRoute() {
  const { setUser } = useAuth();
  const verify = useCallback(
    async (hash: string, search: string) => {
      await completeSignupEmailConfirmation(hash, search);
      try {
        const profile = await getProfile();
        const role = String(profile?.role ?? "").toLowerCase();
        if (role !== "tutor" && role !== "admin") {
          throw new Error("This account does not have Tutor access.");
        }
        setUser(profile);
      } catch (error) {
        await logout();
        throw error;
      }
    },
    [setUser],
  );

  return (
    <EmailVerificationPage
      portalName="Tutor Portal"
      continueHref="/tutor/dashboard"
      signInHref="/"
      verify={verify}
    />
  );
}
