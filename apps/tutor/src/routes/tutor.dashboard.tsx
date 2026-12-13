import { createFileRoute, Link } from "@tanstack/react-router";
import {
  AlertCircle,
  ArrowRight,
  TrendingUp,
  CircleCheck,
  Clock3,
  Clipboard,
  Plus,
} from "lucide-react";
import { useEffect, useState } from "react";
import { CourseThumb } from "@/components/course-thumb";
import { logDashboardTiming } from "../../../api-timing";
import { getPublishedTutorCourses, getTutorAnalytics, type Course } from "@/lib/api";
import { Skeleton } from "@/components/ui/skeleton";
import { useAuth } from "@/lib/auth";

export const Route = createFileRoute("/tutor/dashboard")({
  component: TutorDashboard,
  pendingComponent: TutorDashboardSkeleton,
});

function TutorDashboardSkeleton() {
  return (
    <div
      className="tutor-dashboard-skeleton mx-auto w-full max-w-[1200px] px-1 pb-24 sm:px-2 lg:pb-8"
      aria-busy="true"
      aria-label="Loading tutor dashboard"
    >
      <header className="mb-6 flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between sm:gap-6">
        <div className="space-y-3">
          <Skeleton className="h-9 w-80 max-w-full sm:h-12 sm:w-[520px]" />
          <Skeleton className="h-4 w-[520px] max-w-[85%]" />
        </div>
        <Skeleton className="hidden h-12 w-52 shrink-0 rounded-full sm:block" />
      </header>
      <section className="mb-6 grid grid-cols-2 gap-3 sm:mb-10 sm:grid-cols-4 sm:gap-5">
        {[0, 1, 2, 3].map((item) => (
          <article
            key={item}
            className="flex min-h-[112px] flex-col justify-between rounded-xl border border-border bg-card p-4"
          >
            <div className="flex items-start justify-between">
              <Skeleton className="h-8 w-14" />
              <Skeleton className="h-6 w-6 rounded-full" />
            </div>
            <Skeleton className="mt-2 h-4 w-[70%]" />
          </article>
        ))}
      </section>
      <section className="overflow-hidden rounded-xl border border-border bg-card">
        <div className="border-b border-border px-4 py-4 sm:px-6 sm:py-5">
          <Skeleton className="h-5 w-40" />
        </div>
        {[0, 1, 2].map((item) => (
          <div
            key={item}
            className="flex items-center border-b border-border px-4 py-4 last:border-b-0 sm:px-6 sm:py-5"
          >
            <Skeleton className="mr-3 h-[70px] w-[70px] shrink-0 rounded-lg sm:mr-5 sm:h-[65px] sm:w-[100px]" />
            <div className="min-w-0 flex-1 space-y-2">
              <Skeleton className="h-5 w-[55%]" />
              <Skeleton className="h-3.5 w-[30%]" />
              <Skeleton className="h-5 w-20 rounded" />
            </div>
            <Skeleton className="ml-3 h-4 w-4 rounded" />
          </div>
        ))}
      </section>
    </div>
  );
}

export function TutorDashboard() {
  const { user, isLoading: authLoading } = useAuth();
  const [courses, setCourses] = useState<Course[]>([]);
  const [totalStudents, setTotalStudents] = useState(0);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const hour = new Date().getHours();
  const greeting = hour < 12 ? "Good Morning" : hour < 18 ? "Good Afternoon" : "Good Evening";
  const stats = [
    {
      value: String(
        courses.filter((course) => course.status?.toLowerCase() === "published").length,
      ),
      label: "Published Courses",
      icon: CircleCheck,
    },
    { value: loading ? "—" : String(totalStudents), label: "Total Students", icon: Clock3 },
    { value: "—", suffix: "of 5", label: "Average Rating", icon: Clipboard },
    { value: "—", label: "Total Earnings", icon: TrendingUp },
  ];

  useEffect(() => {
    let active = true;
    if (authLoading)
      return () => {
        active = false;
      };
    if (!user?.id) {
      setError("Your tutor profile could not be identified.");
      setLoading(false);
      return () => {
        active = false;
      };
    }
    const startedAt = performance.now();
    Promise.all([getPublishedTutorCourses(user.id), getTutorAnalytics()])
      .then(([items, analytics]) => {
        if (!active) return;
        setCourses(items);
        const metrics = Array.isArray(analytics?.course_metrics) ? analytics.course_metrics : [];
        const ownedCourseIds = new Set(items.map((course) => course.id));
        const ownedMetrics = metrics.filter((metric: any) => {
          const metricCourse = metric?.course ?? {};
          const metricCourseId = String(
            metric.course_id ?? metric.course_id_id ?? metricCourse.id ?? "",
          );
          return Boolean(metricCourseId) && ownedCourseIds.has(metricCourseId);
        });
        const summedStudents = ownedMetrics.reduce((total: number, metric: any) => {
          const count = Number(
            metric.enrollment_count ?? metric.students_enrolled ?? metric.enrolled_students ?? 0,
          );
          return total + (Number.isFinite(count) ? count : 0);
        }, 0);
        setTotalStudents(summedStudents);
      })
      .catch((cause: unknown) => {
        if (active) setError(cause instanceof Error ? cause.message : "Could not load courses.");
      })
      .finally(() => {
        logDashboardTiming("tutor", "dashboard", startedAt);
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [authLoading, user?.id]);

  if (loading) {
    return <TutorDashboardSkeleton />;
  }

  return (
    <div className="mx-auto w-full max-w-[1200px] px-1 pb-24 sm:px-2 lg:pb-8">
      <header className="mb-6 flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between sm:gap-6">
        <div>
          <h1 className="font-[Georgia,'Times_New_Roman',serif] text-[1.8rem] font-bold leading-[1.2] text-[#1a4d2e] dark:text-[#a7d8ae] sm:text-[2.375rem]">
            {greeting}, {user?.first_name ?? user?.full_name?.split(" ")[0] ?? "Tutor"}
          </h1>
          <p className="mt-2 text-xs font-semibold leading-[1.4] text-foreground sm:text-base">
            Your teaching at a glance. Manage your courses, support learners, and track your impact.
          </p>
        </div>
        <Link
          to="/tutor/builder"
          className="hidden shrink-0 items-center justify-center gap-2 rounded-full bg-primary px-6 py-3 text-base font-semibold text-primary-foreground shadow-md transition hover:bg-primary-dark sm:inline-flex"
        >
          <Plus className="h-4 w-4" />
          Create a New Course
        </Link>
      </header>

      <section
        aria-label="Teaching overview"
        className="mb-6 grid grid-cols-2 gap-3 sm:mb-10 sm:grid-cols-4 sm:gap-5"
      >
        {stats.map(({ value, suffix, label, icon: Icon }) => (
          <article
            key={label}
            className="flex min-h-[112px] flex-col justify-between rounded-xl border border-[#e5e7eb] bg-white p-4 shadow-sm dark:border-[#293b30] dark:bg-[#111b16]"
          >
            <div className="flex items-start justify-between gap-2">
              <div className="text-[2rem] font-semibold leading-none tracking-[-1px] text-[#111827] dark:text-white">
                {value}
                {suffix && (
                  <span className="ml-1.5 text-base font-normal tracking-normal text-[#6b7280]">
                    {suffix}
                  </span>
                )}
              </div>
              <Icon className="h-6 w-6 shrink-0 text-[#22c55e]" aria-hidden="true" />
            </div>
            <p className="mt-2 text-xs font-semibold text-[#6b7280] dark:text-[#a6b8aa] sm:text-[0.95rem] sm:font-medium">
              {label}
            </p>
          </article>
        ))}
      </section>

      <section className="overflow-hidden rounded-xl border border-[#e5e7eb] bg-white dark:border-[#293b30] dark:bg-[#111b16]">
        <h2 className="border-b border-[#e5e7eb] px-4 py-4 text-base font-medium text-[#1a4d2e] dark:border-[#293b30] dark:text-[#a7d8ae] sm:px-6 sm:py-5 sm:text-[1.2rem]">
          Published Courses
        </h2>

        <div>
          {loading && (
            <p className="px-4 py-8 text-sm text-muted-foreground sm:px-6">Loading courses...</p>
          )}
          {error && (
            <p
              role="alert"
              className="flex items-center gap-2 px-4 py-8 text-sm text-red-600 sm:px-6"
            >
              <AlertCircle className="h-4 w-4" />
              {error}
            </p>
          )}
          {!loading && !error && courses.length === 0 && (
            <p className="px-4 py-8 text-sm text-muted-foreground sm:px-6">
              No published courses are available yet. Create a course to get started.
            </p>
          )}
          {courses.map((course) => (
            <Link
              key={course.id}
              to="/tutor/builder"
              search={{ courseId: course.id }}
              className="group flex items-center border-b border-[#e5e7eb] px-4 py-4 transition hover:bg-[#f9fafb] last:border-b-0 dark:border-[#293b30] dark:hover:bg-[#17251d] sm:px-6 sm:py-5"
            >
              <div className="mr-3 h-[70px] w-[70px] shrink-0 overflow-hidden rounded-lg bg-[#eee] sm:mr-5 sm:h-[65px] sm:w-[100px]">
                <CourseThumb
                  variant={course.image}
                  color={course.color}
                  title={course.title}
                  thumbnail={course.thumbnail}
                  className="h-full w-full"
                />
              </div>

              <div className="min-w-0 flex-1">
                <h3 className="truncate text-[0.95rem] font-semibold text-[#111827] dark:text-white sm:text-[1.1rem]">
                  {course.title}
                </h3>
                <p className="mt-1 mb-[6px] text-xs text-[#6b7280] dark:text-[#a6b8aa] sm:text-[0.9rem] sm:mb-2">
                  By {course.instructor}
                </p>
                <span
                  className={
                    course.status?.toLowerCase() === "published"
                      ? "inline-block rounded px-2 py-1 text-[0.65rem] font-semibold tracking-[0.5px] text-[#059669] bg-[#e6f7f0] dark:bg-[#173629] dark:text-[#86efac]"
                      : "inline-block rounded px-2 py-1 text-[0.65rem] font-semibold tracking-[0.5px] text-[#4b5563] bg-[#f3f4f6] dark:bg-[#293b30] dark:text-[#d1d5db]"
                  }
                >
                  {course.status}
                </span>
              </div>

              <ArrowRight className="ml-2 h-4 w-4 shrink-0 text-[#9ca3af] transition group-hover:translate-x-0.5 group-hover:text-[#22c55e] sm:h-[1.2rem] sm:w-[1.2rem] sm:p-0.5" />
            </Link>
          ))}
        </div>
      </section>
    </div>
  );
}
