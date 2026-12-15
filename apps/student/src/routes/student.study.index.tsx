import { createFileRoute, Link } from "@tanstack/react-router";
import { ArrowRight, PlayCircle } from "lucide-react";
import { useEffect, useState } from "react";
import { CourseThumb } from "@/components/course-thumb";
import { getMyEnrollments } from "@/lib/api";
import { StudentPageSkeleton } from "@/components/student-page-skeleton";
import { setSelectedCourseSlug } from "@/lib/student-onboarding";

export const Route = createFileRoute("/student/study/")({
  component: StudyCoursePicker,
  pendingComponent: () => <StudentPageSkeleton variant="course-picker" />,
});

function StudyCoursePicker() {
  const [courses, setCourses] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let active = true;
    setLoading(true);
    setError(null);
    getMyEnrollments()
      .then((enrollments) => {
        if (!active) return;
        const enrolledCourses = (Array.isArray(enrollments) ? enrollments : [])
          .map((enrollment: any) => {
            const course = enrollment?.course;
            if (!course) return null;
            return {
              ...course,
              progress:
                typeof enrollment?.progress === "number"
                  ? enrollment.progress
                  : Number(course.progress ?? 0),
            };
          })
          .filter(Boolean);
        setCourses(enrolledCourses);
      })
      .catch((cause: unknown) => {
        if (!active) return;
        setError(cause instanceof Error ? cause.message : "Could not load your courses.");
        setCourses([]);
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, []);

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h2 className="text-[24px] font-semibold tracking-tight">
            Choose a course to start studying
          </h2>
          <p className="mt-1 text-sm text-muted-foreground">
            Select one of your enrolled courses, then continue with lessons.
          </p>
        </div>
        <Link
          to="/student/my-learning"
          className="inline-flex items-center gap-1.5 rounded-[14px] border border-border px-4 py-2 text-sm font-medium hover:bg-secondary"
        >
          My learning <ArrowRight className="h-4 w-4" />
        </Link>
      </div>

      {loading ? (
        <StudentPageSkeleton variant="course-picker" />
      ) : error ? (
        <div className="card-surface border-red-200 bg-red-50 p-6 text-sm text-red-700">
          {error}
        </div>
      ) : courses.length === 0 ? (
        <div className="card-surface p-4 text-sm text-muted-foreground">
          No enrolled course yet. Go to{" "}
          <Link to="/student/explore" className="font-medium text-primary hover:underline">
            Explore
          </Link>{" "}
          and enroll in a course first.
        </div>
      ) : (
        <div className="grid gap-4 md:grid-cols-2">
          {courses.map((course) => (
            <Link
              key={course.id}
              to="/student/study/$slug"
              params={{ slug: course.slug }}
              onClick={() => setSelectedCourseSlug(course.slug)}
              className="group card-surface flex gap-3 p-3 transition-colors hover:border-primary/40 hover:bg-secondary/40"
            >
              <div className="h-20 w-28 shrink-0 overflow-hidden rounded-xl">
                <CourseThumb
                  variant={course.image}
                  color={course.color}
                  thumbnail={course.thumbnail}
                  title={course.title}
                />
              </div>
              <div className="min-w-0 flex-1">
                <div className="text-[11px] font-medium text-muted-foreground">
                  {course.category}
                </div>
                <div className="mt-1 truncate text-sm font-semibold group-hover:text-primary transition-colors">
                  {course.title}
                </div>
                <div className="mt-2 flex items-center gap-2 text-xs text-muted-foreground">
                  <PlayCircle className="h-3.5 w-3.5" />
                  <span>
                    {Math.max(0, Math.min(100, Math.round(Number(course.progress ?? 0))))}% complete
                  </span>
                </div>
              </div>
              <ArrowRight className="h-4 w-4 shrink-0 self-center text-muted-foreground group-hover:text-primary" />
            </Link>
          ))}
        </div>
      )}
    </div>
  );
}
