import { createFileRoute, Link } from "@tanstack/react-router";
import { CourseBuilder } from "../../../tutor/src/components/course-builder";
import { TutorPageSkeleton } from "../../../tutor/src/components/tutor-page-skeleton";
import { adminCourseBuilderApi } from "@/lib/admin-learning";

export const Route = createFileRoute("/admin/course-builder")({
  component: AdminCourseBuilder,
  pendingComponent: () => <TutorPageSkeleton variant="builder" />,
});

function AdminCourseBuilder() {
  return (
    <div className="mx-auto w-full max-w-[1200px] space-y-4 px-1 pb-24 sm:px-2 lg:pb-8">
      <Link to="/admin/courses" className="text-sm font-semibold text-primary hover:underline">
        Back to Courses
      </Link>
      <CourseBuilder api={adminCourseBuilderApi} />
    </div>
  );
}
