import { createFileRoute, Link } from "@tanstack/react-router";
import { useCallback, useEffect, useState } from "react";
import {
  Activity,
  Award,
  BookOpen,
  GraduationCap,
  MessageCircle,
  RefreshCw,
  Star,
  TrendingDown,
  TrendingUp,
  Users,
  Zap,
} from "lucide-react";
import {
  CartesianGrid,
  Legend,
  Line,
  LineChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import { PageSkeleton } from "@/components/ui/page-skeleton";
import { logDashboardTiming } from "../../../api-timing";
import {
  getAdminLmsAnalytics,
  getAdminPendingCourses,
  type AdminLmsAnalytics,
  type AdminPendingCourse,
} from "@/lib/api";

export const Route = createFileRoute("/admin/")({
  component: AdminDashboard,
});

const activitySeries = [
  { key: "new_users", label: "New users", color: "#22c55e" },
  { key: "new_enrollments", label: "Enrollments", color: "#3b82f6" },
  { key: "quiz_attempts", label: "Quiz attempts", color: "#f59e0b" },
  { key: "certificates_issued", label: "Certificates", color: "#8b5cf6" },
] as const;

function formatNumber(value: number) {
  return new Intl.NumberFormat().format(value);
}

function formatMonth(value: string) {
  const date = new Date(`${value}-01T00:00:00`);
  return Number.isNaN(date.getTime())
    ? value
    : date.toLocaleDateString(undefined, { month: "short" });
}

function formatMonthYear(value: Date) {
  return new Intl.DateTimeFormat(undefined, { month: "long", year: "numeric" }).format(value);
}

function MetricCard({
  icon: Icon,
  label,
  value,
  detail,
  to,
}: {
  icon: typeof Users;
  label: string;
  value: string;
  detail?: string;
  to?: "/admin/students" | "/admin/courses" | "/admin/enrollments" | "/admin/certificates" | "/admin/lessons" | "/admin/quizzes" | "/admin/reports";
}) {
  const content = (
    <>
      <div className="flex items-start justify-between gap-3">
        <div className="grid h-10 w-10 place-items-center rounded-xl bg-primary/10 text-primary">
          <Icon className="h-5 w-5" aria-hidden="true" />
        </div>
        <div className="text-right">
          <div className="text-2xl font-semibold tracking-tight">{value}</div>
          <div className="text-xs text-muted-foreground">{label}</div>
        </div>
      </div>
      {detail && <p className="mt-4 text-xs text-muted-foreground">{detail}</p>}
    </>
  );

  const className =
    "block rounded-2xl border border-border bg-card p-5 shadow-sm transition hover:-translate-y-0.5 hover:border-primary/40 hover:shadow-md";

  return to ? (
    <Link to={to} className={className}>
      {content}
    </Link>
  ) : (
    <div className={className}>{content}</div>
  );
}

export function AdminDashboard() {
  const [data, setData] = useState<AdminLmsAnalytics | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [pendingCourses, setPendingCourses] = useState<AdminPendingCourse[]>([]);
  const [pendingCoursesLoading, setPendingCoursesLoading] = useState(true);
  const [pendingCoursesError, setPendingCoursesError] = useState<string | null>(null);

  const loadAnalytics = useCallback(async () => {
    const startedAt = performance.now();
    setLoading(true);
    setError(null);
    try {
      setData(await getAdminLmsAnalytics());
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : "Could not load platform analytics.");
    } finally {
      logDashboardTiming("admin", "dashboard", startedAt);
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void loadAnalytics();
  }, [loadAnalytics]);

  const loadPendingCourses = useCallback(async () => {
    setPendingCoursesLoading(true);
    setPendingCoursesError(null);
    try {
      setPendingCourses(await getAdminPendingCourses());
    } catch (cause) {
      setPendingCoursesError(
        cause instanceof Error ? cause.message : "Could not load pending course approvals.",
      );
    } finally {
      setPendingCoursesLoading(false);
    }
  }, []);

  useEffect(() => {
    void loadPendingCourses();
  }, [loadPendingCourses]);

  if (loading) return <PageSkeleton variant="dashboard" />;

  if (error || !data) {
    return (
      <div className="rounded-2xl border border-destructive/30 bg-card p-6">
        <h2 className="font-semibold">Platform analytics unavailable</h2>
        <p className="mt-2 text-sm text-muted-foreground">
          {error ?? "The API did not return platform analytics."}
        </p>
        <button
          type="button"
          onClick={() => void loadAnalytics()}
          className="mt-4 inline-flex items-center gap-2 rounded-lg bg-primary px-4 py-2 text-sm font-medium text-primary-foreground"
        >
          <RefreshCw className="h-4 w-4" aria-hidden="true" />
          Try again
        </button>
      </div>
    );
  }

  const { statistics, analytics } = data;
  const now = new Date();
  const currentMonthKey = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, "0")}`;
  const completedMonths = [...analytics.monthly_activity]
    .filter((month) => month.month < currentMonthKey)
    .sort((a, b) => a.month.localeCompare(b.month));
  const lastCompletedMonth = completedMonths.at(-1);
  const previousCompletedMonth = completedMonths.at(-2);
  const projectionMonths = completedMonths.slice(-3);
  const estimateNextMonth = (key: "new_users" | "new_enrollments") =>
    projectionMonths.length === 3
      ? Math.round(
          projectionMonths.reduce((total, month) => total + month[key], 0) /
            projectionMonths.length,
        )
      : null;
  const monthOverMonthChange = (current: number | undefined, previous: number | undefined) => {
    if (current === undefined || previous === undefined || previous === 0) return null;
    return Math.round(((current - previous) / previous) * 100);
  };
  const userChange = monthOverMonthChange(
    lastCompletedMonth?.new_users,
    previousCompletedMonth?.new_users,
  );
  const enrollmentChange = monthOverMonthChange(
    lastCompletedMonth?.new_enrollments,
    previousCompletedMonth?.new_enrollments,
  );
  const nextMonth = new Date(now.getFullYear(), now.getMonth() + 1, 1);

  return (
    <div className="space-y-6">
      <header className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <p className="text-sm text-muted-foreground">Platform overview</p>
          <h1 className="mt-1 text-3xl font-semibold tracking-tight">Admin dashboard</h1>
          <p className="mt-2 text-sm text-muted-foreground">
            Aggregate learning, community, and platform activity.
          </p>
        </div>
        <div className="flex flex-wrap gap-2">
          <Link
            to="/admin/students"
            className="inline-flex items-center gap-2 rounded-lg border border-border bg-card px-4 py-2 text-sm font-medium transition hover:bg-secondary"
          >
            <Users className="h-4 w-4" aria-hidden="true" />
            Students
          </Link>
          <Link
            to="/admin/courses"
            className="inline-flex items-center gap-2 rounded-lg border border-border bg-card px-4 py-2 text-sm font-medium transition hover:bg-secondary"
          >
            <BookOpen className="h-4 w-4" aria-hidden="true" />
            Courses
          </Link>
          <Link
            to="/admin/learning"
            className="inline-flex items-center gap-2 rounded-lg border border-border bg-card px-4 py-2 text-sm font-medium transition hover:bg-secondary"
          >
            <GraduationCap className="h-4 w-4" aria-hidden="true" />
            My learning
          </Link>
          <button
            type="button"
            onClick={() => void loadAnalytics()}
            className="inline-flex items-center gap-2 rounded-lg bg-primary px-4 py-2 text-sm font-medium text-primary-foreground transition hover:bg-primary/90"
          >
            <RefreshCw className="h-4 w-4" aria-hidden="true" />
            Refresh
          </button>
        </div>
      </header>

      <section
        aria-labelledby="pending-course-approvals-heading"
        className="rounded-2xl border border-amber-500/30 bg-card p-5 shadow-sm sm:p-6"
      >
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h2 id="pending-course-approvals-heading" className="font-semibold">
              Courses awaiting approval
            </h2>
            <p className="mt-1 text-sm text-muted-foreground">
              Review tutor submissions and approve them for publishing.
            </p>
          </div>
          <Link
            to="/admin/courses"
            className="inline-flex items-center rounded-lg border border-border px-3 py-2 text-sm font-medium transition hover:bg-secondary"
          >
            All courses
          </Link>
        </div>
        {pendingCoursesLoading ? (
          <p role="status" className="mt-4 text-sm text-muted-foreground">
            Loading pending approvals...
          </p>
        ) : pendingCoursesError ? (
          <div className="mt-4 flex flex-wrap items-center justify-between gap-3">
            <p role="alert" className="text-sm text-destructive">
              {pendingCoursesError}
            </p>
            <button
              type="button"
              onClick={() => void loadPendingCourses()}
              className="text-sm font-semibold text-primary hover:underline"
            >
              Try again
            </button>
          </div>
        ) : pendingCourses.length ? (
          <ul className="mt-4 divide-y divide-border">
            {pendingCourses.slice(0, 5).map((course) => (
              <li
                key={course.id}
                className="flex flex-wrap items-center justify-between gap-3 py-3 first:pt-0 last:pb-0"
              >
                <div className="min-w-0">
                  <p className="truncate text-sm font-medium">{course.title}</p>
                  {course.instructor && (
                    <p className="mt-0.5 text-xs text-muted-foreground">{course.instructor}</p>
                  )}
                </div>
                <Link
                  to="/admin/courses"
                  search={{ courseId: course.id }}
                  className="shrink-0 rounded-lg bg-amber-600 px-3 py-2 text-xs font-semibold text-white transition hover:bg-amber-700"
                >
                  Review course
                </Link>
              </li>
            ))}
          </ul>
        ) : (
          <p className="mt-4 rounded-lg border border-dashed border-border px-4 py-5 text-center text-sm text-muted-foreground">
            No courses are waiting for approval.
          </p>
        )}
      </section>

      <section aria-label="Platform totals" className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <MetricCard
          icon={Users}
          label="Total users"
          value={formatNumber(statistics.users.total)}
          detail={`${formatNumber(statistics.users.students)} students · ${formatNumber(statistics.users.tutors)} tutors · ${formatNumber(statistics.users.admins)} admins`}
          to="/admin/students"
        />
        <MetricCard
          icon={BookOpen}
          label="Courses"
          value={formatNumber(statistics.courses.total)}
          detail={`${formatNumber(statistics.courses.published)} published · ${formatNumber(statistics.courses.draft)} drafts · ${formatNumber(statistics.courses.cancelled)} cancelled`}
          to="/admin/courses"
        />
        <MetricCard
          icon={Activity}
          label="Active enrollments"
          value={formatNumber(statistics.enrollments.active)}
          detail={`${formatNumber(statistics.enrollments.completed)} completed of ${formatNumber(statistics.enrollments.total)} total`}
          to="/admin/enrollments"
        />
        <MetricCard
          icon={Award}
          label="Certificates issued"
          value={formatNumber(statistics.certificates_issued)}
          to="/admin/certificates"
        />
      </section>

      <section
        aria-label="Learning and community totals"
        className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4"
      >
        <MetricCard
          icon={GraduationCap}
          label="Lessons completed"
          value={formatNumber(statistics.lessons_completed)}
          to="/admin/lessons"
        />
        <MetricCard
          icon={Activity}
          label="Quiz pass rate"
          value={`${statistics.quiz_pass_rate_percent}%`}
          detail={`${formatNumber(statistics.quizzes_passed)} passed · ${formatNumber(statistics.quiz_attempts)} attempts`}
          to="/admin/quizzes"
        />
        <MetricCard icon={Zap} label="XP awarded" value={formatNumber(statistics.xp_awarded)} to="/admin/reports" />
        <MetricCard
          icon={Star}
          label="Course ratings"
          value={`${statistics.course_ratings.average.toFixed(2)} / 5`}
          detail={`${formatNumber(statistics.course_ratings.total)} ratings`}
          to="/admin/courses"
        />
      </section>

      <section aria-labelledby="platform-trends-heading" className="space-y-4">
        <div>
          <h2 id="platform-trends-heading" className="text-lg font-semibold">
            Platform trends &amp; outlook
          </h2>
          <p className="mt-1 text-xs text-muted-foreground">
            Changes compare completed months. Run-rate estimates use the average of the last three
            completed months.
          </p>
        </div>
        <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
          {[
            {
              label: "New users",
              current: lastCompletedMonth?.new_users,
              previous: previousCompletedMonth?.new_users,
              change: userChange,
            },
            {
              label: "New enrollments",
              current: lastCompletedMonth?.new_enrollments,
              previous: previousCompletedMonth?.new_enrollments,
              change: enrollmentChange,
            },
          ].map(({ label, current, previous, change }) => {
            const TrendIcon = change === null ? null : change >= 0 ? TrendingUp : TrendingDown;
            const comparisonLabel =
              change === null
                ? previous === 0 && current !== undefined && current > 0
                  ? `New activity in ${lastCompletedMonth ? formatMonth(lastCompletedMonth.month) : "latest month"}`
                  : "Not enough data to compare"
                : `${change > 0 ? "+" : ""}${change}% vs. ${
                    previousCompletedMonth
                      ? formatMonth(previousCompletedMonth.month)
                      : "previous month"
                  }`;
            return (
              <article
                key={label}
                className="rounded-2xl border border-border bg-card p-5 shadow-sm"
              >
                <p className="text-xs font-medium text-muted-foreground">{label}</p>
                <p className="mt-2 text-2xl font-semibold tracking-tight">
                  {current === undefined ? "—" : formatNumber(current)}
                </p>
                <p
                  className={`mt-2 inline-flex items-center gap-1 text-xs font-medium ${
                    change === null
                      ? "text-muted-foreground"
                      : change > 0
                        ? "text-emerald-700 dark:text-emerald-300"
                        : change < 0
                          ? "text-amber-700 dark:text-amber-300"
                          : "text-muted-foreground"
                  }`}
                >
                  {TrendIcon && <TrendIcon className="h-3.5 w-3.5" aria-hidden="true" />}
                  {comparisonLabel}
                </p>
                <p className="mt-1 text-[11px] text-muted-foreground">
                  {lastCompletedMonth ? formatMonth(lastCompletedMonth.month) : "Completed month"}
                </p>
              </article>
            );
          })}
          {[
            { label: "Next month · new users", estimate: estimateNextMonth("new_users") },
            { label: "Next month · enrollments", estimate: estimateNextMonth("new_enrollments") },
          ].map(({ label, estimate }) => (
            <article key={label} className="rounded-2xl border border-primary/20 bg-primary/5 p-5">
              <p className="text-xs font-medium text-muted-foreground">{label}</p>
              <p className="mt-2 text-2xl font-semibold tracking-tight">
                {estimate === null ? "—" : formatNumber(estimate)}
              </p>
              <p className="mt-2 text-xs text-muted-foreground">
                {estimate === null
                  ? "Three completed months of history are needed."
                  : `${formatMonthYear(nextMonth)} run-rate estimate`}
              </p>
            </article>
          ))}
        </div>
      </section>

      <section className="grid gap-6 lg:grid-cols-[minmax(0,1.6fr)_minmax(260px,1fr)]">
        <div className="rounded-2xl border border-border bg-card p-5 sm:p-6">
          <div>
            <h2 className="font-semibold">Monthly platform activity</h2>
            <p className="mt-1 text-xs text-muted-foreground">
              New users, enrollments, quiz attempts, and certificates across the last 12 months.
            </p>
          </div>
          {analytics.monthly_activity.length > 0 ? (
            <div className="mt-5" role="img" aria-label="Monthly platform activity line chart">
              <ResponsiveContainer width="100%" height={300}>
                <LineChart
                  data={analytics.monthly_activity}
                  margin={{ top: 8, right: 12, bottom: 4, left: -12 }}
                >
                  <CartesianGrid stroke="var(--border)" strokeDasharray="4 4" />
                  <XAxis
                    dataKey="month"
                    tickFormatter={formatMonth}
                    tick={{ fill: "var(--muted-foreground)", fontSize: 11 }}
                    axisLine={false}
                    tickLine={false}
                    minTickGap={16}
                  />
                  <YAxis
                    allowDecimals={false}
                    tick={{ fill: "var(--muted-foreground)", fontSize: 11 }}
                    axisLine={false}
                    tickLine={false}
                    width={42}
                  />
                  <Tooltip
                    labelFormatter={(label) => formatMonth(String(label))}
                    formatter={(value, name) => [formatNumber(Number(value)), String(name)]}
                    contentStyle={{
                      backgroundColor: "var(--card)",
                      borderColor: "var(--border)",
                      borderRadius: "0.75rem",
                    }}
                  />
                  <Legend />
                  {activitySeries.map(({ key, label, color }) => (
                    <Line
                      key={key}
                      type="monotone"
                      dataKey={key}
                      name={label}
                      stroke={color}
                      strokeWidth={2}
                      dot={{ r: 2 }}
                      activeDot={{ r: 5 }}
                    />
                  ))}
                </LineChart>
              </ResponsiveContainer>
            </div>
          ) : (
            <p className="mt-5 rounded-lg border border-dashed border-border px-4 py-8 text-center text-sm text-muted-foreground">
              Monthly activity data will appear here when available.
            </p>
          )}
        </div>

        <div className="rounded-2xl border border-border bg-card p-5 sm:p-6">
          <h2 className="font-semibold">Community activity</h2>
          <p className="mt-1 text-xs text-muted-foreground">Platform-wide totals</p>
          <div className="mt-5 space-y-4">
            <div className="flex items-center justify-between gap-3 rounded-xl bg-secondary/60 p-4">
              <span className="inline-flex items-center gap-2 text-sm">
                <MessageCircle className="h-4 w-4 text-primary" aria-hidden="true" />
                Discussions
              </span>
              <strong>{formatNumber(statistics.discussions)}</strong>
            </div>
            <div className="flex items-center justify-between gap-3 rounded-xl bg-secondary/60 p-4">
              <span className="inline-flex items-center gap-2 text-sm">
                <MessageCircle className="h-4 w-4 text-primary" aria-hidden="true" />
                Forum posts
              </span>
              <strong>{formatNumber(statistics.forum_posts)}</strong>
            </div>
            <div className="rounded-xl border border-border p-4 text-sm">
              <div className="font-medium">Learning as an admin</div>
              <p className="mt-1 text-xs leading-5 text-muted-foreground">
                Enroll in published courses and follow the learner study experience.
              </p>
              <Link
                to="/admin/learning"
                className="mt-3 inline-flex text-xs font-semibold text-primary hover:underline"
              >
                Browse courses
              </Link>
            </div>
          </div>
        </div>
      </section>
    </div>
  );
}
