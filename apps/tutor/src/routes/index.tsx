// apps/tutor/src/routes/index.tsx
import { createFileRoute, Link } from "@tanstack/react-router";
import { TutorAuthPage } from "@/components/tutor-auth-page";

export const Route = createFileRoute("/")({
  head: () => ({
    meta: [
      { title: "Tutor - Techbridge" },
      { name: "description", content: "Tutor application for the TechBridge instructor workspace." },
    ],
  }),
  component: TutorAuthPage,
});