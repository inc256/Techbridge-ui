import { createFileRoute, Link } from "@tanstack/react-router";
import { AlertCircle, BarChart3, Plus } from "lucide-react";
import { useEffect, useState } from "react";
import { CourseThumb } from "@/components/course-thumb";
import { TutorPageSkeleton } from "@/components/tutor-page-skeleton";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { getCourses, getTutorAnalytics, type Course } from "@/lib/api";
import {
  EmeraldCard,
  ProgressBar,
  SkillMasteryRing,
  WeeklyBarsChart,
} from "../../../emerald-ui";

export const Route = createFileRoute("/tutor/analytics")({
  component: Analytics,
  pendingComponent: () => <TutorPageSkeleton variant="analytics" />,
});

function Analytics() {
  const [courses, setCourses] = useState<Course[]>([]);
  const [analytics, setAnalytics] = useState<any>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let active = true;
    Promise.all([getCourses(), getTutorAnalytics()])
      .then(([items, data]) => {
        if (!active) return;
        setCourses(items);
        setAnalytics(data);
      })
      .catch((cause: unknown) => {
        if (active) setError(cause instanceof Error ? cause.message : "Could not load courses.");
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, []);

  if (loading) return <TutorPageSkeleton variant="analytics" />;

  const courseMetrics = Array.isArray(analytics?.course_metrics) ? analytics.course_metrics : [];
  const managedCourseCount = Number(analytics?.courses_managed ?? courseMetrics.length);
  const studentsEnrolled = Number(analytics?.students_enrolled ?? 0);

  return (
    <div className="mx-auto w-full max-w-[1200px] space-y-6 px-1 pb-24 sm:px-2 lg:pb-8">
      <header className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-[#1a4d2e] dark:text-[#a7d8ae]">Analytics</h1>
          <p className="mt-1 text-sm text-muted-foreground">
            Enrollment and lesson-completion data from the LMS API.
          </p>
        </div>
        <Link
          to="/tutor/builder"
          className="inline-flex items-center gap-2 rounded-lg bg-primary px-4 py-2.5 text-sm font-semibold text-primary-foreground hover:bg-primary-dark"
        >
          <Plus className="h-4 w-4" /> Create course
        </Link>
      </header>

      {error && (
        <Alert variant="error">
          <AlertCircle aria-hidden="true" />
          <AlertDescription>{error}</AlertDescription>
        </Alert>
      )}

      <section className="grid gap-4 sm:grid-cols-3">
        <EmeraldCard className="p-5">
          <p className="text-sm text-muted-foreground">Courses managed</p>
          <p className="mt-2 text-3xl font-semibold">{managedCourseCount}</p>
        </EmeraldCard>
        <EmeraldCard className="p-5">
          <p className="text-sm text-muted-foreground">Students enrolled</p>
          <p className="mt-2 text-3xl font-semibold">{studentsEnrolled}</p>
        </EmeraldCard>
        <EmeraldCard className="p-5">
          <p className="text-sm text-muted-foreground">Average lesson progress</p>
          {(() => {
            const average = courseMetrics.length
              ? Math.round(courseMetrics.reduce((sum: number, metric: any) => sum + Number(metric.average_progress_percent ?? 0), 0) / courseMetrics.length)
              : 0;
            return <SkillMasteryRing value={average} label="Average progress" />;
          })()}
        </EmeraldCard>
      </section>
      {courseMetrics.length > 0 && (
        <EmeraldCard className="p-5">
          <h2 className="mb-4 font-semibold">Course performance</h2>
          <WeeklyBarsChart
            values={courseMetrics.map((metric: any) => Number(metric.average_progress_percent ?? 0))}
            labels={courseMetrics.map((metric: any, index: number) => String(metric.course?.title ?? `Course ${index + 1}`).slice(0, 12))}
          />
        </EmeraldCard>
      )}

      <section className="overflow-hidden rounded-xl border border-border bg-card">
        <h2 className="border-b border-border px-5 py-4 font-semibold">Course performance</h2>
        {courseMetrics.length === 0 ? (
          <p className="px-5 py-8 text-sm text-muted-foreground">
            No course analytics are available yet.
          </p>
        ) : (
          courseMetrics.map((metric: any, index: number) => {
            const courseId = String(metric.course_id ?? metric.course?.id ?? "");
            const course = courses.find((item) => item.id === courseId);
            const courseTitle = metric.course?.title ?? course?.title ?? `Course ${index + 1}`;
            const students = Number(
              metric.enrollment_count ?? metric.students_enrolled ?? metric.enrolled_students ?? 0,
            );
            const completed = Number(
              metric.completed_count ?? metric.students_completed ?? metric.completed_students ?? 0,
            );
            const progress = Number(metric.average_progress_percent ?? 0);
            return (
              <Link
                key={courseId || index}
                to="/tutor/builder"
                search={courseId ? { courseId } : undefined}
                className="flex flex-wrap items-center gap-4 border-b border-border px-5 py-4 last:border-b-0 hover:bg-secondary/40"
              >
                <div className="h-14 w-20 shrink-0 overflow-hidden rounded-lg bg-secondary">
                  <CourseThumb
                    variant={course?.image ?? ""}
                    color={course?.color}
                    thumbnail={course?.thumbnail}
                    title={courseTitle}
                    className="h-full w-full"
                  />
                </div>
                <span className="min-w-0 flex-1 truncate text-sm font-medium">{courseTitle}</span>
                <span className="text-xs text-muted-foreground">{students} students</span>
                <span className="text-xs text-muted-foreground">{completed} completed</span>
                <span className="rounded-md bg-secondary px-2 py-1 text-xs">
                  {Number.isFinite(progress) ? `${Math.round(progress)}% progress` : "—"}
                </span>
                <div className="w-full">
                  <ProgressBar
                    value={Number.isFinite(progress) ? Math.max(0, Math.min(100, progress)) : 0}
                  />
                </div>
              </Link>
            );
          })
        )}
      </section>
    </div>
  );
}

export default Analytics;
