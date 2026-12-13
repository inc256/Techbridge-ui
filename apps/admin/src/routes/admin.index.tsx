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
  Users,
  Zap,
} from "lucide-react";
import { PageSkeleton } from "@/components/ui/page-skeleton";
import { logDashboardTiming } from "../../../api-timing";
import { getAdminLmsAnalytics, type AdminLmsAnalytics } from "@/lib/api";

export const Route = createFileRoute("/admin/")({
  component: AdminDashboard,
});

const activitySeries = [
  { key: "new_users", label: "New users", color: "bg-primary" },
  { key: "new_enrollments", label: "Enrollments", color: "bg-blue-500" },
  { key: "quiz_attempts", label: "Quiz attempts", color: "bg-amber-500" },
  { key: "certificates_issued", label: "Certificates", color: "bg-violet-500" },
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

function MetricCard({
  icon: Icon,
  label,
  value,
  detail,
}: {
  icon: typeof Users;
  label: string;
  value: string;
  detail?: string;
}) {
  return (
    <div className="rounded-2xl border border-border bg-card p-5 shadow-sm">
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
    </div>
  );
}

export function AdminDashboard() {
  const [data, setData] = useState<AdminLmsAnalytics | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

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
  const maximumActivity = Math.max(
    1,
    ...analytics.monthly_activity.flatMap((month) => activitySeries.map(({ key }) => month[key])),
  );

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

      <section aria-label="Platform totals" className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <MetricCard
          icon={Users}
          label="Total users"
          value={formatNumber(statistics.users.total)}
          detail={`${formatNumber(statistics.users.students)} students · ${formatNumber(statistics.users.tutors)} tutors · ${formatNumber(statistics.users.admins)} admins`}
        />
        <MetricCard
          icon={BookOpen}
          label="Courses"
          value={formatNumber(statistics.courses.total)}
          detail={`${formatNumber(statistics.courses.published)} published · ${formatNumber(statistics.courses.draft)} drafts · ${formatNumber(statistics.courses.cancelled)} cancelled`}
        />
        <MetricCard
          icon={Activity}
          label="Active enrollments"
          value={formatNumber(statistics.enrollments.active)}
          detail={`${formatNumber(statistics.enrollments.completed)} completed of ${formatNumber(statistics.enrollments.total)} total`}
        />
        <MetricCard
          icon={Award}
          label="Certificates issued"
          value={formatNumber(statistics.certificates_issued)}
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
        />
        <MetricCard
          icon={Activity}
          label="Quiz pass rate"
          value={`${statistics.quiz_pass_rate_percent}%`}
          detail={`${formatNumber(statistics.quizzes_passed)} passed · ${formatNumber(statistics.quiz_attempts)} attempts`}
        />
        <MetricCard icon={Zap} label="XP awarded" value={formatNumber(statistics.xp_awarded)} />
        <MetricCard
          icon={Star}
          label="Course ratings"
          value={`${statistics.course_ratings.average.toFixed(2)} / 5`}
          detail={`${formatNumber(statistics.course_ratings.total)} ratings`}
        />
      </section>

      <section className="grid gap-6 lg:grid-cols-[minmax(0,1.6fr)_minmax(260px,1fr)]">
        <div className="rounded-2xl border border-border bg-card p-5 sm:p-6">
          <div>
            <h2 className="font-semibold">Monthly activity</h2>
            <p className="mt-1 text-xs text-muted-foreground">
              New users, enrollments, quiz attempts, and certificates for the last 12 months.
            </p>
          </div>
          <div
            role="img"
            aria-label="Monthly activity chart"
            className="mt-6 grid h-48 grid-cols-12 items-end gap-1 sm:gap-2"
          >
            {analytics.monthly_activity.map((month) => (
              <div key={month.month} className="flex h-full min-w-0 flex-col justify-end">
                <div className="flex h-full items-end justify-center gap-px border-b border-border">
                  {activitySeries.map(({ key, label, color }) => {
                    const value = month[key];
                    return (
                      <div
                        key={key}
                        title={`${label}: ${formatNumber(value)}`}
                        className={`w-1/4 rounded-t-sm ${color}`}
                        style={{
                          height: value ? `${Math.max(3, (value / maximumActivity) * 100)}%` : 0,
                        }}
                      />
                    );
                  })}
                </div>
                <span className="mt-2 truncate text-center text-[10px] text-muted-foreground">
                  {formatMonth(month.month)}
                </span>
              </div>
            ))}
          </div>
          <div className="mt-5 flex flex-wrap gap-x-4 gap-y-2">
            {activitySeries.map(({ key, label, color }) => (
              <span
                key={key}
                className="inline-flex items-center gap-2 text-xs text-muted-foreground"
              >
                <span className={`h-2.5 w-2.5 rounded-sm ${color}`} aria-hidden="true" />
                {label}
              </span>
            ))}
          </div>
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
