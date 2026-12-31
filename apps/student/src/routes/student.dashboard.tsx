// apps/student/src/routes/student.dashboard.tsx
import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import {
  AlertCircle,
  ArrowRight,
  Award,
  BarChart3,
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
import { resolveCourseThumbnail } from "@/components/course-thumb";
import { StudentDashboardSkeleton } from "@/components/student-dashboard-skeleton";
import { WeeklyCoursePlan } from "@/components/weekly-course-plan";
import { logDashboardTiming } from "../../../api-timing";
import {
  getCourses,
  getCourseCatalogStats,
  getMyEnrollments,
  getSavedLiveCourses,
  getStudentAnalytics,
  type Course,
  type StudentEnrollment,
} from "@/lib/api";
import { useAuth } from "@/lib/auth";
import { EmeraldCourseCard } from "../../../emerald-ui";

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
  const navigate = useNavigate();
  const [activeTab, setActiveTab] = useState<DashboardTab>("in-progress");
  const [enrollments, setEnrollments] = useState<Enrollment[]>([]);
  const [courses, setCourses] = useState<Course[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [courseStatsError, setCourseStatsError] = useState(false);
  const [loadAttempt, setLoadAttempt] = useState(0);
  const [resolvedProgress, setResolvedProgress] = useState<Record<string, number>>({});
  const name = user?.first_name ?? user?.full_name?.split(" ")[0] ?? "Learner";

  useEffect(() => {
    let active = true;
    async function loadDashboard() {
      const startedAt = performance.now();
      setLoading(true);
      setError(null);
      setCourseStatsError(false);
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
        let failedCourseStats = false;
        const coursesWithStats = await Promise.all(
          availableCourses.map(async (course) => {
            if (course.lessons > 0) return course;
            try {
              const stats = await getCourseCatalogStats(course.id);
              const lessonCount = Math.max(course.lessons, stats.lessonCount);
              return {
                ...course,
                lessons: lessonCount,
                duration: course.duration || stats.duration,
                raw: { ...course.raw, total_lessons: lessonCount },
              };
            } catch (cause) {
              failedCourseStats = true;
              console.error(`Could not load lesson details for course ${course.id}:`, cause);
              return course;
            }
          }),
        );
        const coursesById = new Map(coursesWithStats.map((course) => [course.id, course]));
        const enrollmentsWithStats = enrollmentList.map((enrollment) => {
          const course = enrollment.course && coursesById.get(enrollment.course.id);
          if (!course || !enrollment.course) return enrollment;
          const lessonCount = Math.max(enrollment.course.lessons, course.lessons);
          return {
            ...enrollment,
            course: {
              ...enrollment.course,
              lessons: lessonCount,
              duration: enrollment.course.duration || course.duration,
              raw: { ...enrollment.course.raw, total_lessons: lessonCount },
            },
          };
        });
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
        setCourses(coursesWithStats);
        setEnrollments(enrollmentsWithStats);
        setCourseStatsError(failedCourseStats);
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
    id: enrollment.id ?? enrollment.course.id,
    course: enrollment.course.title,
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
        {courseStatsError && (
          <p className="student-course-stats-error" role="alert">
            Some course lesson counts could not be loaded.{" "}
            <button type="button" onClick={() => setLoadAttempt((attempt) => attempt + 1)}>
              Try again
            </button>
          </p>
        )}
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
            const parsedDays = Number.parseInt(course.duration, 10);
            const bannerVariant = /excel|spreadsheet|analytics/i.test(`${course.category} ${course.title}`)
              ? "excel"
              : /prompt|ai|engineering/i.test(`${course.category} ${course.title}`)
                ? "prompt"
                : "word";

            return (
              <EmeraldCourseCard
                key={course.id}
                title={course.title}
                author={course.instructor || "Tutor"}
                description={course.summary || course.description}
                category={course.category || "Course"}
                track={course.level || ""}
                thumbnail={resolveCourseThumbnail(course.thumbnail)}
                bannerVariant={bannerVariant}
                level={course.level || ""}
                lessonsCount={course.lessons}
                durationDays={Number.isFinite(parsedDays) ? parsedDays : 30}
                learnersCount={course.students}
                price={course.price}
                isFree={String(course.price).toLowerCase() === "free" || course.price === "$0"}
                status={item.badge}
                progress={item.status === "saved" ? undefined : item.progress}
                continueLabel={item.action}
                onView={() => void navigate({ to: "/student/course/$slug", params: { slug: course.slug } })}
              />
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
          className="mt-12 mb-8 overflow-hidden rounded-2xl border border-border bg-card shadow-sm"
          aria-labelledby="student-progress-chart-heading"
        >
          <div className="flex items-start justify-between gap-4 border-b border-border bg-secondary/30 px-5 py-4 sm:px-6 sm:py-5">
            <div className="flex min-w-0 items-start gap-3">
              <span className="grid h-10 w-10 shrink-0 place-items-center rounded-xl bg-primary/10 text-primary">
                <BarChart3 className="h-5 w-5" aria-hidden="true" />
              </span>
              <div className="min-w-0">
                <h3 id="student-progress-chart-heading" className="font-semibold text-foreground">
                  Progress by course
                </h3>
                <p className="mt-1 text-sm text-muted-foreground">
                  Compare your current progress across active enrollments.
                </p>
              </div>
            </div>
            <span className="hidden shrink-0 rounded-full border border-border bg-card px-3 py-1 text-xs font-medium text-muted-foreground sm:inline-flex">
              {progressChartData.length} active{" "}
              {progressChartData.length === 1 ? "course" : "courses"}
            </span>
          </div>
          <div className="p-4 sm:p-6">
            {progressChartData.length > 0 ? (
              <div className="grid gap-3 md:grid-cols-2 2xl:grid-cols-3">
                {progressChartData.map((item) => (
                  <article
                    key={item.id}
                    className="rounded-xl border border-border bg-background/70 p-4 transition-shadow hover:shadow-sm sm:p-5"
                  >
                    <div className="mb-3 flex items-start justify-between gap-3">
                      <h4 className="line-clamp-2 min-w-0 text-sm font-semibold leading-5 text-foreground">
                        {item.course}
                      </h4>
                      <span className="shrink-0 rounded-full bg-primary/10 px-2.5 py-1 text-xs font-bold tabular-nums text-primary">
                        {item.progress}%
                      </span>
                    </div>
                    <div
                      className="h-2 overflow-hidden rounded-full bg-secondary"
                      role="progressbar"
                      aria-label={`${item.course} progress`}
                      aria-valuemin={0}
                      aria-valuemax={100}
                      aria-valuenow={item.progress}
                    >
                      <div
                        className="h-full rounded-full bg-primary transition-[width]"
                        style={{ width: `${item.progress}%` }}
                      />
                    </div>
                  </article>
                ))}
              </div>
            ) : (
              <p className="rounded-xl border border-dashed border-border bg-background/60 px-4 py-10 text-center text-sm text-muted-foreground">
                Your course progress chart will appear here after you enroll in a course.
              </p>
            )}
          </div>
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
          <div className="student-recommended-course-grid grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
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
                <EmeraldCourseCard
                  key={course.id}
                  title={course.title}
                  author={course.instructor || "Tutor"}
                  description={course.summary || course.description}
                  category={course.category || "Course"}
                  track={course.level || ""}
                  thumbnail={resolveCourseThumbnail(course.thumbnail)}
                  bannerVariant={/excel|spreadsheet|analytics/i.test(`${course.category} ${course.title}`)
                    ? "excel"
                    : /prompt|ai|engineering/i.test(`${course.category} ${course.title}`)
                      ? "prompt"
                      : "word"}
                  level={course.level || ""}
                  lessonsCount={course.lessons}
                  durationDays={Number.parseInt(course.duration, 10) || 30}
                  learnersCount={course.students}
                  price={course.price}
                  isFree={String(course.price).toLowerCase() === "free" || course.price === "$0"}
                  status="Recommended"
                  continueLabel="View course"
                  onView={() => void navigate({ to: "/student/course/$slug", params: { slug: course.slug } })}
                />
              ))
            )}
          </div>
        </section>
      </div>
    </div>
  );
}

export default Dashboard;
