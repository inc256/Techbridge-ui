// apps/student/src/routes/student.dashboard.tsx
import { createFileRoute, Link } from "@tanstack/react-router";
import {
  AlertCircle,
  ArrowRight,
  Award,
  Bookmark,
  BookOpen,
  CalendarDays,
  CheckCircle2,
  ClipboardCheck,
  Clock3,
  Compass,
  MessageCircle,
  MoreVertical,
  TrendingUp,
  Trophy,
} from "lucide-react";
import { useEffect, useState } from "react";
import { Bar, BarChart, CartesianGrid, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";
import { CourseThumb } from "@/components/course-thumb";
import { StudentDashboardSkeleton } from "@/components/student-dashboard-skeleton";
import { WeeklyCoursePlan } from "@/components/weekly-course-plan";
import { logDashboardTiming } from "../../../api-timing";
import {
  getCourses,
  getMyEnrollments,
  getSavedLiveCourses,
  getStudentAnalytics,
  type Course,
  type StudentEnrollment,
} from "@/lib/api";
import { useAuth } from "@/lib/auth";

export const Route = createFileRoute("/student/dashboard")({
  component: Dashboard,
  pendingComponent: StudentDashboardSkeleton,
});

type Enrollment = StudentEnrollment;

type DashboardTab = "in-progress" | "completed" | "saved";

interface DashboardCourse {
  course: Course;
  status: DashboardTab;
  progress?: number;
  badge: string;
  action: string;
  actionDetail: string;
  destination: "course";
}

function asRecord(value: unknown): Record<string, unknown> {
  return typeof value === "object" && value !== null ? (value as Record<string, unknown>) : {};
}

function Dashboard() {
  const { user } = useAuth();
  const [activeTab, setActiveTab] = useState<DashboardTab>("in-progress");
  const [enrollments, setEnrollments] = useState<Enrollment[]>([]);
  const [courses, setCourses] = useState<Course[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [loadAttempt, setLoadAttempt] = useState(0);
  const [resolvedProgress, setResolvedProgress] = useState<Record<string, number>>({});
  const name = user?.first_name ?? user?.full_name?.split(" ")[0] ?? "Learner";

  useEffect(() => {
    let active = true;
    async function loadDashboard() {
      const startedAt = performance.now();
      setLoading(true);
      setError(null);
      try {
        const [availableCourses, enrollmentList, analytics] = await Promise.all([
          getCourses(),
          getMyEnrollments(),
          getStudentAnalytics(),
        ]);
        const analyticsRecord = asRecord(analytics);
        if (!Array.isArray(analyticsRecord.course_progress)) {
          throw new Error("Student analytics response did not include course progress.");
        }
        const courseProgress = new Map<string, number>();
        for (const progress of analyticsRecord.course_progress) {
          const record = asRecord(progress);
          const course = asRecord(record.course);
          if (typeof course.id === "string" && typeof record.completion_percent === "number") {
            courseProgress.set(course.id, record.completion_percent);
          }
        }
        const progressEntries = enrollmentList.map((enrollment) => {
          if (!enrollment.course) return [enrollment.id, null] as const;
          if (enrollment.status.toLowerCase() === "expired") {
            return [enrollment.id, null] as const;
          }
          if (enrollment.status.toLowerCase() === "completed") return [enrollment.id, 100] as const;

          const directProgress = enrollment.progress ?? enrollment.course.progress;
          if (typeof directProgress === "number" && Number.isFinite(directProgress)) {
            return [enrollment.id, Math.max(0, Math.min(100, directProgress))] as const;
          }

          return [enrollment.id, courseProgress.get(enrollment.course.id) ?? 0] as const;
        });
        if (!active) return;
        setCourses(availableCourses);
        setEnrollments(enrollmentList);
        setResolvedProgress(
          Object.fromEntries(
            progressEntries
              .filter(
                (entry): entry is readonly [string, number] =>
                  Boolean(entry[0]) && entry[1] != null,
              )
              .map(([id, progress]) => [id, progress]),
          ),
        );
      } catch (cause) {
        if (active) {
          console.error("Failed to load student learning dashboard:", cause);
          setError("We couldn't load your learning dashboard. Please try again.");
        }
      } finally {
        logDashboardTiming("student", "dashboard", startedAt);
        if (active) setLoading(false);
      }
    }
    void loadDashboard();
    return () => {
      active = false;
    };
  }, [loadAttempt]);

  const today = new Date();
  const h = today.getHours();
  const greeting = h < 12 ? "Good Morning" : h < 18 ? "Good Afternoon" : "Good Evening";

  const getProgress = (enrollment: Enrollment) =>
    enrollment.status.toLowerCase() === "completed"
      ? 100
      : (resolvedProgress[enrollment.id ?? ""] ??
        enrollment.progress ??
        enrollment.course?.progress ??
        0);
  const linkedEnrollments = enrollments.filter(
    (enrollment): enrollment is Enrollment & { course: Course } => Boolean(enrollment.course),
  );
  const completed = linkedEnrollments.filter(
    (enrollment) =>
      enrollment.status.toLowerCase() === "completed" || getProgress(enrollment) === 100,
  );
  const inProgress = linkedEnrollments.filter(
    (enrollment) =>
      enrollment.status.toLowerCase() !== "expired" && !completed.includes(enrollment),
  );
  const progressChartData = inProgress.map((enrollment) => ({
    course:
      enrollment.course.title.length > 22
        ? `${enrollment.course.title.slice(0, 20)}…`
        : enrollment.course.title,
    progress: Math.max(0, Math.min(100, Math.round(getProgress(enrollment)))),
  }));
  const averageProgress = inProgress.length
    ? Math.round(
        inProgress.reduce((total, enrollment) => total + getProgress(enrollment), 0) /
          inProgress.length,
      )
    : 0;
  const planTasks = inProgress.flatMap((enrollment) =>
    enrollment.weeklyPlan.flatMap((week) =>
      week.tasks.map((task) => ({
        enrollmentId: enrollment.id,
        taskId: task.id,
      })),
    ),
  );
  const completedPlanTasks = planTasks.filter(({ enrollmentId, taskId }) =>
    enrollments
      .find((enrollment) => enrollment.id === enrollmentId)
      ?.completedTaskIds.includes(taskId),
  ).length;
  const todayStart = new Date();
  todayStart.setHours(0, 0, 0, 0);
  const upcomingDeadlines = inProgress
    .flatMap((enrollment) => {
      const course = enrollment.course;
      if (!course) return [];
      const deadlineValue =
        enrollment.status.toLowerCase() === "extension"
          ? enrollment.expiresAt
          : (enrollment.originalDeadlineAt ?? enrollment.expiresAt);
      if (!deadlineValue) return [];

      const deadline = new Date(deadlineValue);
      if (Number.isNaN(deadline.getTime())) return [];
      deadline.setHours(0, 0, 0, 0);
      const daysRemaining = Math.ceil((deadline.getTime() - todayStart.getTime()) / 86400000);
      return daysRemaining >= 0 && daysRemaining <= 14
        ? [{ enrollment, course, deadline, daysRemaining }]
        : [];
    })
    .sort((a, b) => a.daysRemaining - b.daysRemaining)
    .slice(0, 3);
  const enrolledSlugs = new Set(linkedEnrollments.map((enrollment) => enrollment.course.slug));
  const savedCourses = getSavedLiveCourses(courses);
  const recommendedCourses = courses
    .filter((course) => !enrolledSlugs.has(course.slug))
    .slice(0, 3);
  const tabs: { id: DashboardTab; desktopLabel: string; mobileLabel: string; count: number }[] = [
    {
      id: "in-progress",
      desktopLabel: "Courses in Progress",
      mobileLabel: "In Progress",
      count: inProgress.length,
    },
    {
      id: "completed",
      desktopLabel: "Completed Courses",
      mobileLabel: "Completed",
      count: completed.length,
    },
    {
      id: "saved",
      desktopLabel: "Saved Courses",
      mobileLabel: "Saved",
      count: savedCourses.length,
    },
  ];

  const displayedCourses: DashboardCourse[] =
    activeTab === "in-progress"
      ? inProgress.map((enrollment) => ({
          course: enrollment.course,
          status: "in-progress",
          progress: getProgress(enrollment),
          badge: "ENROLLED",
          action: "View course",
          actionDetail: enrollment.course.duration || "Course details",
          destination: "course",
        }))
      : activeTab === "completed"
        ? completed.map((enrollment) => ({
            course: enrollment.course,
            status: "completed",
            progress: getProgress(enrollment),
            badge: "COMPLETED",
            action: "View course",
            actionDetail: enrollment.course.duration,
            destination: "course",
          }))
        : savedCourses.map((course) => ({
            course,
            status: "saved",
            badge: "SAVED",
            action: "View course",
            actionDetail: course.duration || "Course details",
            destination: "course" as const,
          }));

  const statsCards = [
    {
      label: "Courses Completed",
      value: completed.length,
      detail: `of ${enrollments.length}`,
      icon: CheckCircle2,
      to: "/student/my-learning",
    },
    { label: "Active Enrollments", value: inProgress.length, detail: "", icon: Clock3, to: "/student/my-learning" },
    { label: "Total Enrolled", value: enrollments.length, detail: "", icon: BookOpen, to: "/student/my-learning" },
    { label: "Saved Courses", value: savedCourses.length, detail: "", icon: Bookmark, to: "/student/bookmarks" },
  ];

  if (loading) {
    return <StudentDashboardSkeleton />;
  }

  if (error) {
    return (
      <div
        role="alert"
        className="m-4 flex flex-col items-center gap-3 rounded-xl border border-destructive/30 bg-destructive/5 p-8 text-center"
      >
        <AlertCircle className="h-8 w-8 text-destructive" aria-hidden="true" />
        <p className="text-sm text-destructive">{error}</p>
        <button
          type="button"
          onClick={() => setLoadAttempt((attempt) => attempt + 1)}
          className="rounded-lg border border-border px-4 py-2 text-sm font-medium hover:bg-secondary"
        >
          Try again
        </button>
      </div>
    );
  }

  const courseTabsSection = (
    <>
      <div className="student-dashboard-tabs" role="tablist" aria-label="Your courses">
        {tabs.map((tab) => (
          <button
            key={tab.id}
            type="button"
            id={`student-tab-${tab.id}`}
            role="tab"
            aria-selected={activeTab === tab.id}
            aria-controls="student-course-panel"
            className={`student-dashboard-tab ${activeTab === tab.id ? "active" : ""}`}
            onClick={() => setActiveTab(tab.id)}
          >
            <span className="student-tab-desktop">
              {tab.desktopLabel} ({tab.count})
            </span>
            <span className="student-tab-mobile">
              {tab.mobileLabel} ({tab.count})
            </span>
          </button>
        ))}
      </div>

      <section
        id="student-course-panel"
        className="student-course-list"
        role="tabpanel"
        aria-labelledby={`student-tab-${activeTab}`}
      >
        {displayedCourses.length === 0 ? (
          <div className="student-empty-courses">
            {activeTab === "saved" ? (
              <Bookmark aria-hidden="true" />
            ) : (
              <BookOpen aria-hidden="true" />
            )}
            <p>
              {activeTab === "saved"
                ? "No saved courses yet."
                : activeTab === "in-progress"
                  ? "No courses in progress yet."
                  : "No completed courses yet."}
            </p>
            <p className="text-sm text-muted-foreground">
              {activeTab === "saved"
                ? "Bookmark a course to keep it handy here."
                : activeTab === "completed"
                  ? "Courses you finish will appear here."
                  : "Explore courses and enroll to start learning."}
            </p>
            <Link to="/student/explore">
              {activeTab === "saved" ? "Browse courses" : "Explore courses"}{" "}
              <ArrowRight aria-hidden="true" />
            </Link>
          </div>
        ) : (
          displayedCourses.map((item) => {
            const { course } = item;
            const continueLink = (
              <Link
                to="/student/course/$slug"
                params={{ slug: course.slug }}
                className="student-continue-button"
              >
                {item.action}
                <span>{item.actionDetail}</span>
              </Link>
            );

            return (
              <article
                key={course.id}
                className={`student-course-card student-course-card--${item.status}`}
              >
                <div className="student-course-top-row">
                  <div className="student-course-image">
                    <CourseThumb
                      variant={course.image}
                      color={course.color}
                      thumbnail={course.thumbnail}
                      title={course.title}
                      className="h-full w-full"
                    />
                  </div>
                  <div className="student-course-info">
                    <h3>{course.title}</h3>
                    <p>By {course.instructor}</p>
                    <span className={`student-course-badge student-course-badge--${item.status}`}>
                      {item.status === "completed" ? (
                        <CheckCircle2 aria-hidden="true" className="h-3 w-3" />
                      ) : item.status === "saved" ? (
                        <Bookmark aria-hidden="true" className="h-3 w-3" />
                      ) : (
                        <Clock3 aria-hidden="true" className="h-3 w-3" />
                      )}
                      {item.badge}
                    </span>
                  </div>
                </div>
                {item.status === "saved" ? (
                  <div className="student-course-saved-note">
                    <Bookmark aria-hidden="true" className="h-3.5 w-3.5" />
                    Saved for later
                  </div>
                ) : (
                  <div className="student-course-progress">
                    {(() => {
                      const progress = Math.max(0, Math.min(100, Math.round(item.progress ?? 0)));
                      return (
                        <>
                          <div
                            className="student-progress-track"
                            role="progressbar"
                            aria-label={`${course.title} progress`}
                            aria-valuemin={0}
                            aria-valuemax={100}
                            aria-valuenow={progress}
                          >
                            <div
                              className="student-progress-fill animate-progress"
                              style={{ width: `${progress}%` }}
                            />
                          </div>
                          <span>{item.status === "completed" ? "Complete" : `${progress}%`}</span>
                        </>
                      );
                    })()}
                  </div>
                )}
                <div className="student-course-actions">
                  {continueLink}
                  <Link
                    to="/student/course/$slug"
                    params={{ slug: course.slug }}
                    className="student-course-more"
                    aria-label={`View ${course.title} details`}
                  >
                    <MoreVertical aria-hidden="true" />
                  </Link>
                </div>
              </article>
            );
          })
        )}
      </section>
    </>
  );

  return (
    <div className="student-dashboard">
      <div className="student-dashboard-content">
        <section className="student-welcome">
          <h2>
            {greeting}, {name}
          </h2>
          <p>Review your enrollments or discover new courses.</p>
        </section>

        <section className="student-stats-grid" aria-label="Learning overview">
          {statsCards.map(({ label, value, detail, icon: Icon, to }) => (
            <Link key={label} to={to} className="student-stat-card transition hover:-translate-y-0.5 hover:border-primary/40">
              <div className="student-stat-top">
                <p className="student-stat-number">
                  {value}
                  {detail && <span>{detail}</span>}
                </p>
                <Icon className="student-stat-icon" aria-hidden="true" />
              </div>
              <p className="student-stat-label">{label}</p>
            </Link>
          ))}
        </section>

        <section className="mb-8 grid gap-4 lg:grid-cols-[minmax(0,1.4fr)_minmax(280px,1fr)]">
          <article className="rounded-xl border border-border bg-card p-4 sm:p-5">
            <div className="flex items-start justify-between gap-4">
              <div>
                <h3 className="font-semibold text-foreground">Your learning snapshot</h3>
                <p className="mt-1 text-sm text-muted-foreground">
                  A quick look at your current course momentum.
                </p>
              </div>
              <span className="grid h-10 w-10 shrink-0 place-items-center rounded-full bg-primary/10 text-primary">
                <TrendingUp aria-hidden="true" className="h-5 w-5" />
              </span>
            </div>
            {inProgress.length > 0 ? (
              <>
                <div className="mt-5 flex items-end justify-between gap-3">
                  <span className="text-3xl font-semibold tracking-tight text-foreground">
                    {averageProgress}%
                  </span>
                  <span className="text-right text-xs text-muted-foreground">
                    average progress
                    <br />
                    across {inProgress.length} active course{inProgress.length === 1 ? "" : "s"}
                  </span>
                </div>
                <div
                  className="mt-2 h-2.5 overflow-hidden rounded-full bg-secondary"
                  role="progressbar"
                  aria-label="Average progress across active courses"
                  aria-valuemin={0}
                  aria-valuemax={100}
                  aria-valuenow={averageProgress}
                >
                  <div
                    className="h-full rounded-full bg-primary transition-[width]"
                    style={{ width: `${averageProgress}%` }}
                  />
                </div>
                <p className="mt-3 text-xs text-muted-foreground">
                  {completedPlanTasks} of {planTasks.length} learning-plan tasks complete
                </p>
              </>
            ) : (
              <p className="mt-5 rounded-lg border border-dashed border-border px-4 py-4 text-sm text-muted-foreground">
                Start a course to see your progress and learning-plan activity here.
              </p>
            )}
          </article>

          <article className="rounded-xl border border-border bg-card p-4 sm:p-5">
            <h3 className="font-semibold text-foreground">Quick access</h3>
            <p className="mt-1 text-sm text-muted-foreground">
              Pick up where you left off or explore more.
            </p>
            <div className="mt-4 grid grid-cols-2 gap-2">
              {[
                { to: "/student/assignments" as const, label: "Assignments", icon: ClipboardCheck },
                { to: "/student/forum" as const, label: "Community", icon: MessageCircle },
                { to: "/student/certificates" as const, label: "Certificates", icon: Trophy },
                { to: "/student/explore" as const, label: "Explore courses", icon: Compass },
              ].map(({ to, label, icon: Icon }) => (
                <Link
                  key={label}
                  to={to}
                  className="inline-flex min-h-11 items-center gap-2 rounded-lg border border-border px-3 py-2 text-xs font-medium text-foreground transition hover:border-primary/40 hover:bg-secondary/40 sm:text-sm"
                >
                  <Icon className="h-4 w-4 shrink-0 text-primary" aria-hidden="true" />
                  <span className="truncate">{label}</span>
                </Link>
              ))}
            </div>
          </article>
        </section>

        {courseTabsSection}

        <section
          className="mb-8 rounded-xl border border-border bg-card p-4 sm:p-5"
          aria-labelledby="student-progress-chart-heading"
        >
          <div className="mb-4">
            <h3 id="student-progress-chart-heading" className="font-semibold text-foreground">
              Progress by course
            </h3>
            <p className="mt-1 text-sm text-muted-foreground">
              Compare your current progress across active enrollments.
            </p>
          </div>
          {progressChartData.length > 0 ? (
            <div role="img" aria-label="Bar chart showing progress for each active course">
              <ResponsiveContainer width="100%" height={250}>
                <BarChart
                  data={progressChartData}
                  margin={{ top: 8, right: 12, bottom: 30, left: 0 }}
                >
                  <CartesianGrid stroke="var(--border)" strokeDasharray="4 4" vertical={false} />
                  <XAxis
                    dataKey="course"
                    axisLine={false}
                    tickLine={false}
                    tick={{ fill: "var(--muted-foreground)", fontSize: 11 }}
                    interval={0}
                    angle={-18}
                    textAnchor="end"
                    height={52}
                  />
                  <YAxis
                    domain={[0, 100]}
                    tickFormatter={(value: number) => `${value}%`}
                    axisLine={false}
                    tickLine={false}
                    tick={{ fill: "var(--muted-foreground)", fontSize: 11 }}
                    width={44}
                  />
                  <Tooltip
                    formatter={(value) => [`${Number(value)}%`, "Progress"]}
                    cursor={{ fill: "var(--secondary)", opacity: 0.5 }}
                  />
                  <Bar
                    dataKey="progress"
                    name="Progress"
                    fill="var(--primary)"
                    radius={[6, 6, 0, 0]}
                    maxBarSize={48}
                  />
                </BarChart>
              </ResponsiveContainer>
            </div>
          ) : (
            <p className="rounded-lg border border-dashed border-border px-4 py-8 text-center text-sm text-muted-foreground">
              Your course progress chart will appear here after you enroll in a course.
            </p>
          )}
        </section>

        <section
          className="mb-8 rounded-xl border border-border bg-card p-4 sm:p-5"
          aria-labelledby="student-deadlines-heading"
        >
          <div className="mb-4 flex items-start gap-3">
            <span className="grid h-10 w-10 shrink-0 place-items-center rounded-full bg-primary/10 text-primary">
              <CalendarDays className="h-5 w-5" aria-hidden="true" />
            </span>
            <div>
              <h3 id="student-deadlines-heading" className="font-semibold text-foreground">
                Upcoming deadlines
              </h3>
              <p className="mt-1 text-sm text-muted-foreground">
                Keep an eye on active courses with deadlines in the next two weeks.
              </p>
            </div>
          </div>
          {upcomingDeadlines.length > 0 ? (
            <div className="grid gap-3 md:grid-cols-2 xl:grid-cols-3">
              {upcomingDeadlines.map(({ enrollment, course, deadline, daysRemaining }) => (
                <Link
                  key={enrollment.id}
                  to="/student/course/$slug"
                  params={{ slug: course.slug }}
                  className="group flex min-w-0 items-center justify-between gap-3 rounded-lg border border-border p-3 transition-colors hover:border-primary/40 hover:bg-secondary/30"
                >
                  <div className="min-w-0">
                    <p className="truncate text-sm font-medium text-foreground">{course.title}</p>
                    <p className="mt-1 text-xs text-muted-foreground">
                      Due{" "}
                      {new Intl.DateTimeFormat(undefined, {
                        month: "short",
                        day: "numeric",
                      }).format(deadline)}
                    </p>
                  </div>
                  <span
                    className={`shrink-0 rounded-full px-2.5 py-1 text-xs font-medium ${
                      daysRemaining <= 3
                        ? "bg-amber-100 text-amber-800 dark:bg-amber-950/40 dark:text-amber-200"
                        : "bg-secondary text-secondary-foreground"
                    }`}
                  >
                    {daysRemaining === 0
                      ? "Due today"
                      : `${daysRemaining} day${daysRemaining === 1 ? "" : "s"} left`}
                  </span>
                </Link>
              ))}
            </div>
          ) : (
            <p className="rounded-lg border border-dashed border-border px-4 py-3 text-sm text-muted-foreground">
              {inProgress.length === 0
                ? "Enroll in an active course to see upcoming deadlines here."
                : "You’re all caught up—no active course deadlines in the next two weeks."}
            </p>
          )}
        </section>

        <WeeklyCoursePlan
          enrollments={enrollments}
          onRefresh={() => setLoadAttempt((attempt) => attempt + 1)}
        />

        <section className="mt-10 space-y-4" aria-labelledby="student-recommended-courses-heading">
          <div className="flex flex-wrap items-end justify-between gap-3">
            <div>
              <h3
                id="student-recommended-courses-heading"
                className="text-xl font-semibold text-foreground"
              >
                Recommended courses
              </h3>
              <p className="mt-1 text-sm text-muted-foreground">
                Published courses you haven’t enrolled in yet.
              </p>
            </div>
            <Link
              to="/student/explore"
              className="inline-flex items-center gap-1 text-sm font-medium text-primary transition-colors hover:text-primary-dark"
            >
              Explore all courses <ArrowRight className="h-4 w-4" aria-hidden="true" />
            </Link>
          </div>
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {recommendedCourses.length === 0 ? (
              <div className="col-span-full rounded-xl border border-dashed border-border p-6 text-center">
                <BookOpen className="mx-auto h-8 w-8 text-muted-foreground" aria-hidden="true" />
                <p className="mt-2 text-sm font-medium">No recommended courses yet</p>
                <p className="mt-1 text-sm text-muted-foreground">
                  There are no other published courses to show right now.
                </p>
                <Link
                  to="/student/explore"
                  className="mt-3 inline-flex text-sm font-medium text-primary hover:underline"
                >
                  Browse courses
                </Link>
              </div>
            ) : (
              recommendedCourses.map((course) => (
                <Link
                  key={course.id}
                  to="/student/course/$slug"
                  params={{ slug: course.slug }}
                  className="group overflow-hidden rounded-xl border border-border bg-card transition-all hover:-translate-y-0.5 hover:border-primary/40 hover:shadow-lg"
                >
                  <div className="relative h-36 overflow-hidden bg-secondary">
                    <CourseThumb
                      variant={course.image}
                      color={course.color}
                      thumbnail={course.thumbnail}
                      title={course.title}
                      className="h-full w-full transition-transform duration-200 group-hover:scale-[1.02]"
                    />
                    <span className="absolute left-3 top-3 rounded-full bg-primary/10 px-2.5 py-1 text-[10px] font-semibold text-primary">
                      Recommended
                    </span>
                  </div>
                  <div className="p-4">
                    <div className="flex items-start justify-between gap-2">
                      <h4 className="line-clamp-2 min-h-10 text-sm font-semibold text-foreground transition-colors group-hover:text-primary">
                        {course.title}
                      </h4>
                      <span className="shrink-0 rounded bg-secondary px-2 py-0.5 text-[10px] font-semibold text-primary">
                        {course.level}
                      </span>
                    </div>
                    <p className="mt-1 truncate text-xs text-muted-foreground">
                      By {course.instructor}
                    </p>
                    <div className="mt-4 flex items-center justify-between border-t border-border pt-3">
                      <span className="text-xs font-medium text-muted-foreground">
                        {course.price}
                      </span>
                      <span className="inline-flex items-center gap-1 text-xs font-semibold text-primary">
                        View course <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
                      </span>
                    </div>
                  </div>
                </Link>
              ))
            )}
          </div>
        </section>
      </div>
    </div>
  );
}

export default Dashboard;
