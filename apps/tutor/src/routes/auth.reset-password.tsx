import { createFileRoute } from "@tanstack/react-router";
import { PasswordResetPage } from "../../../password-reset-page";

export const Route = createFileRoute("/auth/reset-password")({
  head: () => ({
    meta: [
      { title: "Reset password — Tutor Portal" },
      { name: "description", content: "Set a new password for your TechBridge Tutor account." },
    ],
  }),
  component: () => <PasswordResetPage portalName="Tutor Portal" signInHref="/" />,
});
