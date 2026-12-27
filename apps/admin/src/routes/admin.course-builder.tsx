import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { CourseBuilder } from "../../../tutor/src/components/course-builder";
import { TutorPageSkeleton } from "../../../tutor/src/components/tutor-page-skeleton";
import { adminCourseBuilderApi } from "@/lib/admin-learning";

export const Route = createFileRoute("/admin/course-builder")({
  validateSearch: (search: Record<string, unknown>) => ({
    courseId: typeof search.courseId === "string" ? search.courseId : undefined,
  }),
  component: AdminCourseBuilder,
  pendingComponent: () => <TutorPageSkeleton variant="builder" />,
});

function AdminCourseBuilder() {
  const { courseId } = Route.useSearch();
  const navigate = useNavigate();
  return (
    <div className="mx-auto w-full max-w-[1200px] space-y-4 px-1 pb-24 sm:px-2 lg:pb-8">
      <Link to="/admin/courses" className="text-sm font-semibold text-primary hover:underline">
        Back to Courses
      </Link>
      {courseId && (
        <p className="rounded-lg border border-amber-200 bg-amber-50 px-4 py-3 text-sm text-amber-900 dark:border-amber-900 dark:bg-amber-950/30 dark:text-amber-200">
          Review the course details and curriculum before approving it for students.
        </p>
      )}
      <CourseBuilder
        courseId={courseId}
        api={adminCourseBuilderApi}
        isAdmin
        onComplete={() => void navigate({ to: "/admin/courses" })}
      />
    </div>
  );
}
