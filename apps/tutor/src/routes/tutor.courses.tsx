import { createFileRoute, Link } from "@tanstack/react-router";
import { AlertCircle, ChevronRight, Plus, Trash2 } from "lucide-react";
import { useEffect, useState } from "react";
import { CourseThumb } from "@/components/course-thumb";
import { TutorPageSkeleton } from "@/components/tutor-page-skeleton";
import { deleteCourse, getTutorCourses, type Course } from "@/lib/api";

export const Route = createFileRoute("/tutor/courses")({
  component: TutorCourses,
  pendingComponent: () => <TutorPageSkeleton variant="courses" />,
});

export function TutorCourses() {
  const [courses, setCourses] = useState<Course[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [successMessage, setSuccessMessage] = useState<string | null>(null);
  const [deletingCourseId, setDeletingCourseId] = useState<string | null>(null);
  const [approvalFilter, setApprovalFilter] = useState<"all" | "approved" | "not-approved">("all");

  useEffect(() => {
    let active = true;
    getTutorCourses()
      .then((items) => {
        if (active) setCourses(items);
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

  if (loading) return <TutorPageSkeleton variant="courses" />;

  const handleDeleteCourse = async (course: Course) => {
    if (
      !window.confirm(
        `Delete "${course.title}" permanently? Courses with learner, payment, certificate, or review history cannot be deleted.`,
      )
    ) {
      return;
    }

    setDeletingCourseId(course.id);
    setError(null);
    setSuccessMessage(null);
    try {
      await deleteCourse(course.id);
      setCourses((current) => current.filter((item) => item.id !== course.id));
      setSuccessMessage(`"${course.title}" was deleted.`);
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : "Could not delete the course.");
    } finally {
      setDeletingCourseId(null);
    }
  };

  const approvedCourses = courses.filter(
    (course) => course.status?.trim().toLowerCase() === "published",
  );
  const notApprovedCourses = courses.filter(
    (course) => course.status?.trim().toLowerCase() !== "published",
  );
  const approvalFilters: { id: typeof approvalFilter; label: string; count: number }[] = [
    { id: "all", label: "All courses", count: courses.length },
    { id: "approved", label: "Approved", count: approvedCourses.length },
    { id: "not-approved", label: "Not approved", count: notApprovedCourses.length },
  ];
  const visibleCourses =
    approvalFilter === "approved"
      ? approvedCourses
      : approvalFilter === "not-approved"
        ? notApprovedCourses
        : courses;

  return (
    <div className="mx-auto w-full max-w-[1200px] px-1 pb-24 sm:px-2 lg:pb-8">
      <section className="overflow-hidden rounded-xl border border-[#e5e7eb] bg-white shadow-[0_1px_3px_rgba(0,0,0,0.02)] dark:border-[#293b30] dark:bg-[#111b16]">
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[#e5e7eb] px-4 py-4 dark:border-[#293b30] sm:px-[30px] sm:py-[24px]">
          <div>
            <h1 className="text-[1.2rem] font-normal text-[#2d5a45] dark:text-[#a7d8ae] sm:text-[1.4rem]">
              My Courses
            </h1>
            <p className="mt-1 text-xs text-[#6b7280] dark:text-[#a6b8aa]">
              Manage drafts, courses waiting for approval, and published courses.
            </p>
          </div>
          <Link
            to="/tutor/builder"
            className="inline-flex items-center gap-2 rounded-lg bg-[#22c55e] px-4 py-2.5 text-sm font-semibold text-white transition hover:bg-[#16a34a]"
          >
            <Plus className="h-4 w-4" /> Create course
          </Link>
        </div>

        <div
          className="flex flex-wrap gap-2 border-b border-[#e5e7eb] px-4 py-3 dark:border-[#293b30] sm:px-[30px]"
          role="group"
          aria-label="Filter courses by approval"
        >
          {approvalFilters.map((filter) => (
            <button
              key={filter.id}
              type="button"
              aria-pressed={approvalFilter === filter.id}
              onClick={() => setApprovalFilter(filter.id)}
              className={`rounded-lg border px-3 py-2 text-xs font-semibold transition ${
                approvalFilter === filter.id
                  ? "border-[#15803d] bg-[#15803d] text-white"
                  : "border-[#d1d5db] bg-white text-[#4b5563] hover:bg-[#f9fafb] dark:border-[#3b4b40] dark:bg-[#111b16] dark:text-[#d1d5db] dark:hover:bg-[#17251d]"
              }`}
            >
              {filter.label} <span className="ml-1 opacity-80">{filter.count}</span>
            </button>
          ))}
        </div>

        <div>
          {successMessage && (
            <p role="status" className="px-4 py-4 text-sm text-green-700 sm:px-[30px]">
              {successMessage}
            </p>
          )}
          {error && (
            <div
              role="alert"
              className="flex items-start gap-3 px-4 py-8 text-sm text-red-600 sm:px-[30px]"
            >
              <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
              <span>{error}</span>
            </div>
          )}
          {!loading && !error && courses.length === 0 && (
            <div className="px-4 py-10 text-center sm:px-[30px]">
              <p className="text-sm text-[#6b7280] dark:text-[#a6b8aa]">
                You have not created any courses yet.
              </p>
            </div>
          )}
          {courses.length > 0 && visibleCourses.length === 0 && (
            <div className="px-4 py-10 text-center sm:px-[30px]">
              <p className="text-sm text-[#6b7280] dark:text-[#a6b8aa]">
                No {approvalFilter === "approved" ? "approved" : "not approved"} courses yet.
              </p>
            </div>
          )}
          {visibleCourses.map((course) => (
            <div
              key={course.id}
              className="flex items-center border-b border-[#e5e7eb] px-4 py-4 last:border-b-0 dark:border-[#293b30] sm:px-[30px] sm:py-6"
            >
              <Link
                to="/tutor/builder"
                search={{ courseId: course.id }}
                className="group flex min-w-0 flex-1 items-center"
              >
                <div className="mr-4 h-20 w-20 shrink-0 overflow-hidden rounded-lg bg-[#eee] sm:mr-6 sm:h-[90px] sm:w-[140px]">
                  <CourseThumb
                    variant={course.image}
                    color={course.color}
                    title={course.title}
                    thumbnail={course.thumbnail}
                    className="h-full w-full"
                  />
                </div>

                <div className="flex min-w-0 flex-1 flex-col justify-center">
                  <h2 className="truncate text-base font-semibold text-[#111827] dark:text-white sm:text-[1.25rem]">
                    {course.title}
                  </h2>
                  <p className="mb-2 mt-1 text-[0.85rem] text-[#6b7280] dark:text-[#a6b8aa] sm:mb-3 sm:text-base">
                    By {course.instructor}
                  </p>
                  <div className="flex flex-wrap items-center gap-2">
                    <span
                      className={`inline-block self-start rounded-md px-2 py-1 text-[0.7rem] font-semibold tracking-[0.5px] sm:px-3 sm:py-[6px] sm:text-[0.8rem] ${
                        course.status?.trim().toLowerCase() === "published"
                          ? "bg-[#e6f7f0] text-[#059669] dark:bg-[#173629] dark:text-[#86efac]"
                          : course.status?.trim().toLowerCase() === "pending approval"
                            ? "bg-amber-100 text-amber-800 dark:bg-amber-950/50 dark:text-amber-300"
                            : "bg-[#f3f4f6] text-[#4b5563] dark:bg-[#293b30] dark:text-[#d1d5db]"
                      }`}
                    >
                      {course.status?.trim().toLowerCase() === "published"
                        ? "Approved"
                        : `Not approved · ${
                            course.status?.trim().toLowerCase() === "pending approval"
                              ? "Pending review"
                              : course.status || "Draft"
                          }`}
                    </span>
                  </div>
                </div>

                <ChevronRight className="ml-2 h-5 w-5 shrink-0 text-[#6b7280] transition-transform group-hover:translate-x-1 group-hover:text-[#111827] dark:text-[#a6b8aa] sm:h-6 sm:w-6" />
              </Link>
              <button
                type="button"
                disabled={deletingCourseId === course.id}
                onClick={() => void handleDeleteCourse(course)}
                aria-label={`Delete ${course.title}`}
                title="Delete course"
                className="ml-3 inline-flex shrink-0 items-center gap-2 rounded-lg border border-red-200 px-3 py-2 text-xs font-semibold text-red-700 transition hover:bg-red-50 disabled:cursor-not-allowed disabled:opacity-50 dark:border-red-900 dark:text-red-300 dark:hover:bg-red-950/40"
              >
                <Trash2 className="h-4 w-4" aria-hidden="true" />
                <span className="hidden sm:inline">
                  {deletingCourseId === course.id ? "Deleting…" : "Delete"}
                </span>
              </button>
            </div>
          ))}
        </div>
      </section>
    </div>
  );
}
