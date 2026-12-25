import { createFileRoute } from "@tanstack/react-router";
import { PasswordResetPage } from "../../../password-reset-page";

export const Route = createFileRoute("/auth/reset-password")({
  head: () => ({
    meta: [
      { title: "Reset password — Admin Portal" },
      { name: "description", content: "Set a new password for your TechBridge Admin account." },
    ],
  }),
  component: () => <PasswordResetPage portalName="Admin Portal" signInHref="/" />,
});
