import { createFileRoute, Outlet } from "@tanstack/react-router";

export const Route = createFileRoute("/admin/learning")({
  component: AdminLearningLayout,
});

function AdminLearningLayout() {
  return <Outlet />;
}
