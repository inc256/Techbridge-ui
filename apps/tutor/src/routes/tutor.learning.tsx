import { createFileRoute, Outlet } from "@tanstack/react-router";

export const Route = createFileRoute("/tutor/learning")({
  component: TutorLearningLayout,
});

function TutorLearningLayout() {
  return <Outlet />;
}
