import { createFileRoute, Link } from "@tanstack/react-router";
import { useCallback, useEffect, useMemo, useState } from "react";
import { BookOpen, CheckCircle2, Clock3, RefreshCw, Search, Users } from "lucide-react";
import { PageSkeleton } from "@/components/ui/page-skeleton";
import { apiRequest } from "@/lib/api";

export const Route = createFileRoute("/admin/enrollments")({
  component: AdminEnrollments,
});

type EnrollmentRecord = {
  id: string;
  userId: string;
  courseId: string;
  status: string;
  attemptNumber: number;
  startsAt: string;
  expiresAt: string;
  completedTasks: number;
};

type CourseRecord = { id: string; title: string };

function asRecord(value: unknown): Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value)
    ? (value as Record<string, unknown>)
    : {};
}

function readRecords(payload: unknown, key: string): Record<string, unknown>[] {
  if (Array.isArray(payload)) return payload.map(asRecord);
  const record = asRecord(payload);
  const results = Array.isArray(record.results)
    ? record.results
    : Array.isArray(record[key])
      ? record[key]
      : null;
  if (!results) throw new Error(`The API did not return ${key}.`);
  return results.map(asRecord);
}

function readText(value: unknown) {
  return typeof value === "string" ? value : "";
}

async function loadEnrollmentRecords() {
  const [enrollmentPayload, coursePayload] = await Promise.all([
    apiRequest<unknown>("/enrollments/"),
    apiRequest<unknown>("/courses/"),
  ]);
  const courses: CourseRecord[] = readRecords(coursePayload, "courses")
    .map((course) => ({
      id: readText(course.id),
      title: readText(course.title),
    }))
    .filter((course) => course.id && course.title);
  const courseTitles = new Map(courses.map((course) => [course.id, course.title]));
  const enrollments = readRecords(enrollmentPayload, "enrollments").map((record) => {
    const completedTaskIds = Array.isArray(record.completed_task_ids)
      ? record.completed_task_ids
      : [];
    return {
      id: readText(record.id),
      userId: readText(record.user_id ?? asRecord(record.user).id),
      courseId: readText(record.course_id ?? asRecord(record.course).id),
      status: readText(record.status) || "Unknown",
      attemptNumber: Number(record.attempt_number) || 1,
      startsAt: readText(record.starts_at),
      expiresAt: readText(record.expires_at),
      completedTasks: completedTaskIds.length,
    } satisfies EnrollmentRecord;
  });
  return { enrollments, courseTitles };
}

function formatDate(value: string) {
  if (!value) return "—";
  const date = new Date(value);
  return Number.isNaN(date.getTime()) ? "—" : date.toLocaleDateString();
}

function AdminEnrollments() {
  const [enrollments, setEnrollments] = useState<EnrollmentRecord[]>([]);
  const [courseTitles, setCourseTitles] = useState<Map<string, string>>(new Map());
  const [search, setSearch] = useState("");
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const load = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const data = await loadEnrollmentRecords();
      setEnrollments(data.enrollments);
      setCourseTitles(data.courseTitles);
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : "Could not load enrollment records.");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void load();
  }, [load]);

  const filteredEnrollments = useMemo(() => {
    const query = search.trim().toLowerCase();
    if (!query) return enrollments;
    return enrollments.filter((enrollment) => {
      const courseTitle = courseTitles.get(enrollment.courseId) ?? "";
      return `${enrollment.userId} ${enrollment.courseId} ${courseTitle} ${enrollment.status}`
        .toLowerCase()
        .includes(query);
    });
  }, [courseTitles, enrollments, search]);

  if (loading) return <PageSkeleton summaryCards={3} columns={7} />;

  if (error) {
    return (
      <div className="rounded-2xl border border-destructive/30 bg-card p-6">
        <h1 className="font-semibold">Enrollments are unavailable</h1>
        <p role="alert" className="mt-2 text-sm text-muted-foreground">
          {error}
        </p>
        <button
          type="button"
          onClick={() => void load()}
          className="mt-4 inline-flex items-center gap-2 rounded-lg bg-primary px-4 py-2 text-sm font-medium text-primary-foreground"
        >
          <RefreshCw className="h-4 w-4" aria-hidden="true" />
          Try again
        </button>
      </div>
    );
  }

  const activeCount = enrollments.filter((item) =>
    ["active", "extension"].includes(item.status.toLowerCase()),
  ).length;
  const completedCount = enrollments.filter(
    (item) => item.status.toLowerCase() === "completed",
  ).length;

  return (
    <div className="space-y-6">
      <header className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <p className="text-sm text-muted-foreground">Platform administration</p>
          <h1 className="mt-1 text-3xl font-semibold tracking-tight">Enrollments</h1>
          <p className="mt-2 max-w-2xl text-sm text-muted-foreground">
            Read-only enrollment records across the platform. Learner attempts are managed by the
            enrollment API.
          </p>
        </div>
        <div className="flex flex-wrap gap-2">
          <Link
            to="/admin/learning"
            className="inline-flex items-center gap-2 rounded-lg border border-border bg-card px-4 py-2 text-sm font-medium transition hover:bg-secondary"
          >
            <BookOpen className="h-4 w-4" aria-hidden="true" />
            Enroll yourself
          </Link>
          <button
            type="button"
            onClick={() => void load()}
            className="inline-flex items-center gap-2 rounded-lg bg-primary px-4 py-2 text-sm font-medium text-primary-foreground transition hover:bg-primary/90"
          >
            <RefreshCw className="h-4 w-4" aria-hidden="true" />
            Refresh
          </button>
        </div>
      </header>

      <section aria-label="Enrollment summary" className="grid gap-4 sm:grid-cols-3">
        <div className="rounded-2xl border border-border bg-card p-5">
          <div className="flex items-center gap-3">
            <Users className="h-5 w-5 text-primary" aria-hidden="true" />
            <span className="text-sm text-muted-foreground">Total enrollments</span>
          </div>
          <div className="mt-3 text-2xl font-semibold">{enrollments.length.toLocaleString()}</div>
        </div>
        <div className="rounded-2xl border border-border bg-card p-5">
          <div className="flex items-center gap-3">
            <Clock3 className="h-5 w-5 text-primary" aria-hidden="true" />
            <span className="text-sm text-muted-foreground">Active</span>
          </div>
          <div className="mt-3 text-2xl font-semibold">{activeCount.toLocaleString()}</div>
        </div>
        <div className="rounded-2xl border border-border bg-card p-5">
          <div className="flex items-center gap-3">
            <CheckCircle2 className="h-5 w-5 text-primary" aria-hidden="true" />
            <span className="text-sm text-muted-foreground">Completed</span>
          </div>
          <div className="mt-3 text-2xl font-semibold">{completedCount.toLocaleString()}</div>
        </div>
      </section>

      <section className="overflow-hidden rounded-2xl border border-border bg-card">
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-border p-4 sm:p-5">
          <div>
            <h2 className="font-semibold">Learner attempts</h2>
            <p className="mt-1 text-xs text-muted-foreground">
              Showing {filteredEnrollments.length.toLocaleString()} of{" "}
              {enrollments.length.toLocaleString()}
            </p>
          </div>
          <label className="relative w-full sm:max-w-xs">
            <Search
              className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground"
              aria-hidden="true"
            />
            <span className="sr-only">Search enrollment records</span>
            <input
              value={search}
              onChange={(event) => setSearch(event.target.value)}
              placeholder="Search course, user ID, status"
              className="h-10 w-full rounded-lg border border-input bg-background pl-9 pr-3 text-sm outline-none focus:ring-2 focus:ring-ring/30"
            />
          </label>
        </div>
        {filteredEnrollments.length === 0 ? (
          <div className="px-6 py-12 text-center">
            <p className="font-medium">No enrollment records found</p>
            <p className="mt-1 text-sm text-muted-foreground">
              {enrollments.length
                ? "Try a different search."
                : "Enrollment records will appear here."}
            </p>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full min-w-[860px] text-left text-sm">
              <thead className="bg-secondary/50 text-xs uppercase tracking-wide text-muted-foreground">
                <tr>
                  <th className="px-4 py-3 font-medium">Learner ID</th>
                  <th className="px-4 py-3 font-medium">Course</th>
                  <th className="px-4 py-3 font-medium">Status</th>
                  <th className="px-4 py-3 font-medium">Attempt</th>
                  <th className="px-4 py-3 font-medium">Tasks done</th>
                  <th className="px-4 py-3 font-medium">Started</th>
                  <th className="px-4 py-3 font-medium">Deadline</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-border">
                {filteredEnrollments.map((enrollment) => (
                  <tr key={enrollment.id}>
                    <td className="px-4 py-4 font-mono text-xs">{enrollment.userId || "—"}</td>
                    <td className="px-4 py-4 font-medium">
                      {courseTitles.get(enrollment.courseId) || `Course ${enrollment.courseId}`}
                    </td>
                    <td className="px-4 py-4">
                      <span className="rounded-full bg-secondary px-2.5 py-1 text-xs font-medium capitalize">
                        {enrollment.status}
                      </span>
                    </td>
                    <td className="px-4 py-4">{enrollment.attemptNumber}</td>
                    <td className="px-4 py-4">{enrollment.completedTasks}</td>
                    <td className="px-4 py-4">{formatDate(enrollment.startsAt)}</td>
                    <td className="px-4 py-4">{formatDate(enrollment.expiresAt)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>
    </div>
  );
}
