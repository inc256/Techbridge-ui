import { useCallback } from "react";
import { createFileRoute } from "@tanstack/react-router";
import { EmailVerificationPage } from "../../../email-verification-page";
import { completeSignupEmailConfirmation, getProfile, logout } from "@/lib/api";
import { useAuth } from "@/lib/auth";

export const Route = createFileRoute("/verify-email")({
  head: () => ({
    meta: [
      { title: "Verify your email — TechBridge" },
      { name: "description", content: "Confirm your TechBridge student account." },
    ],
  }),
  component: StudentEmailVerificationRoute,
});

function StudentEmailVerificationRoute() {
  const { setUser } = useAuth();
  const verify = useCallback(
    async (hash: string, search: string) => {
      await completeSignupEmailConfirmation(hash, search);
      try {
        setUser(await getProfile());
      } catch (error) {
        await logout();
        throw error;
      }
    },
    [setUser],
  );

  return (
    <EmailVerificationPage
      portalName="Student Portal"
      continueHref="/student/dashboard"
      signInHref="/"
      verify={verify}
    />
  );
}
