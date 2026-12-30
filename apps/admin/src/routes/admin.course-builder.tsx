import { useEffect, useState } from "react";
import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { CourseBuilder } from "../../../tutor/src/components/course-builder";
import { TutorPageSkeleton } from "../../../tutor/src/components/tutor-page-skeleton";
import { adminCourseBuilderApi } from "@/lib/admin-learning";
import { CourseReviewPanel } from "@/components/course-review-panel";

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
  const [showEditor, setShowEditor] = useState(!courseId);

  useEffect(() => {
    setShowEditor(!courseId);
  }, [courseId]);

  return (
    <div className="mx-auto w-full max-w-[1200px] space-y-4 px-1 pb-24 sm:px-2 lg:pb-8">
      <Link to="/admin/courses" className="text-sm font-semibold text-primary hover:underline">
        Back to Courses
      </Link>
      {courseId && (
        <CourseReviewPanel
          courseId={courseId}
          onComplete={() => void navigate({ to: "/admin/courses" })}
        />
      )}
      {courseId && (
        <button
          type="button"
          onClick={() => setShowEditor((current) => !current)}
          className="rounded-lg border border-border px-4 py-2 text-sm font-semibold text-foreground hover:bg-muted"
        >
          {showEditor ? "Hide course editor" : "Edit course"}
        </button>
      )}
      {showEditor && (
        <CourseBuilder
          courseId={courseId}
          api={adminCourseBuilderApi}
          isAdmin
          onComplete={() => void navigate({ to: "/admin/courses" })}
        />
      )}
    </div>
  );
}
