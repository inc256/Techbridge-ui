import { createFileRoute } from "@tanstack/react-router";
import { useCallback, useEffect, useState } from "react";
import {
  AlertTriangle,
  BarChart3,
  BookOpen,
  CheckCircle2,
  Clock3,
  ClipboardCheck,
  Mail,
  RefreshCw,
  Users,
} from "lucide-react";
import { PageSkeleton } from "@/components/ui/page-skeleton";
import {
  getAdminAtRiskLearners,
  getAdminAssignmentTotalScore,
  getAdminClientErrorReports,
  getAdminCourseHealth,
  getAdminPendingWork,
  gradeAdminAssignmentSubmission,
  updateAdminClientErrorReportStatus,
  type AdminClientErrorReport,
  type AdminAnalyticsPage,
  type AdminAtRiskLearner,
  type AdminCourseHealth,
  type AdminPendingWork,
} from "@/lib/api";

export const Route = createFileRoute("/admin/reports")({
  component: AdminReports,
});

type ReportTab = "at-risk" | "course-health" | "pending-work" | "error-reports";
type GradeDialogState = {
  submission: AdminPendingWork;
  totalScore: number | null;
};

const pageSize = 25;

const tabs: Array<{ id: ReportTab; label: string }> = [
  { id: "at-risk", label: "At-risk learners" },
  { id: "course-health", label: "Course health" },
  { id: "pending-work", label: "Pending submissions" },
  { id: "error-reports", label: "Error reports" },
];

function formatNumber(value: number) {
  return new Intl.NumberFormat().format(value);
}

function formatDate(value: string | null | undefined) {
  if (!value) return "Not available";
  const date = new Date(value);
  return Number.isNaN(date.getTime())
    ? "Not available"
    : new Intl.DateTimeFormat(undefined, { dateStyle: "medium" }).format(date);
}

function formatRiskReason(reason: AdminAtRiskLearner["risk_reason"]) {
  switch (reason) {
    case "expired":
      return "Expired";
    case "expiring_soon":
      return "Expiring soon";
    case "inactive":
      return "Inactive";
    case "low_progress":
      return "Low progress";
  }
}

function riskStyle(reason: AdminAtRiskLearner["risk_reason"]) {
  return reason === "expired" || reason === "low_progress"
    ? "bg-red-100 text-red-800 dark:bg-red-950/40 dark:text-red-300"
    : "bg-amber-100 text-amber-800 dark:bg-amber-950/40 dark:text-amber-200";
}

function priorityStyle(priority: AdminPendingWork["priority"]) {
  if (priority === "urgent") return "bg-red-100 text-red-800 dark:bg-red-950/40 dark:text-red-300";
  if (priority === "due")
    return "bg-amber-100 text-amber-800 dark:bg-amber-950/40 dark:text-amber-200";
  return "bg-secondary text-secondary-foreground";
}

function MetricCard({
  label,
  value,
  icon: Icon,
  detail,
}: {
  label: string;
  value: string;
  icon: typeof Users;
  detail: string;
}) {
  return (
    <div className="rounded-xl border border-border bg-card p-4 shadow-sm">
      <div className="flex items-start justify-between gap-3">
        <div>
          <p className="text-sm text-muted-foreground">{label}</p>
          <p className="mt-1 text-2xl font-semibold">{value}</p>
        </div>
        <span className="grid h-10 w-10 place-items-center rounded-lg bg-primary/10 text-primary">
          <Icon className="h-5 w-5" aria-hidden="true" />
        </span>
      </div>
      <p className="mt-3 text-xs text-muted-foreground">{detail}</p>
    </div>
  );
}

function EmptyTableRow({ columns, message }: { columns: number; message: string }) {
  return (
    <tr>
      <td colSpan={columns} className="px-4 py-10 text-center text-sm text-muted-foreground">
        {message}
      </td>
    </tr>
  );
}

function AdminReports() {
  const [activeTab, setActiveTab] = useState<ReportTab>("at-risk");
  const [offset, setOffset] = useState(0);
  const [inactiveDays, setInactiveDays] = useState(14);
  const [atRisk, setAtRisk] = useState<AdminAnalyticsPage<AdminAtRiskLearner> | null>(null);
  const [courseHealth, setCourseHealth] = useState<AdminAnalyticsPage<AdminCourseHealth> | null>(
    null,
  );
  const [pendingWork, setPendingWork] = useState<AdminAnalyticsPage<AdminPendingWork> | null>(null);
  const [errorReports, setErrorReports] = useState<AdminClientErrorReport[]>([]);
  const [errorReportsLoading, setErrorReportsLoading] = useState(false);
  const [errorReportsError, setErrorReportsError] = useState<string | null>(null);
  const [updatingErrorReport, setUpdatingErrorReport] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [gradeDialog, setGradeDialog] = useState<GradeDialogState | null>(null);
  const [gradeScore, setGradeScore] = useState("");
  const [gradeError, setGradeError] = useState<string | null>(null);
  const [loadingGrade, setLoadingGrade] = useState<string | null>(null);
  const [savingGrade, setSavingGrade] = useState(false);
  const [notice, setNotice] = useState<string | null>(null);

  const loadData = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const [riskData, courseData, pendingData] = await Promise.all([
        getAdminAtRiskLearners(pageSize, offset, inactiveDays),
        getAdminCourseHealth(pageSize, offset),
        getAdminPendingWork(pageSize, offset),
      ]);
      setAtRisk(riskData);
      setCourseHealth(courseData);
      setPendingWork(pendingData);
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : "Could not load Admin analytics.");
    } finally {
      setLoading(false);
    }
  }, [inactiveDays, offset]);

  useEffect(() => {
    void loadData();
  }, [loadData]);

  const loadErrorReports = useCallback(async () => {
    setErrorReportsLoading(true);
    setErrorReportsError(null);
    try {
      const response = await getAdminClientErrorReports();
      setErrorReports(response.results);
    } catch (cause) {
      setErrorReportsError(cause instanceof Error ? cause.message : "Could not load error reports.");
    } finally {
      setErrorReportsLoading(false);
    }
  }, []);

  async function changeErrorReportStatus(
    report: AdminClientErrorReport,
    status: AdminClientErrorReport["status"],
  ) {
    setUpdatingErrorReport(report.id);
    setErrorReportsError(null);
    try {
      const response = await updateAdminClientErrorReportStatus(report.id, status);
      setErrorReports((current) =>
        current.map((item) => item.id === response.report.id ? response.report : item),
      );
      setNotice(`Report marked ${status}.`);
    } catch (cause) {
      setErrorReportsError(
        cause instanceof Error ? cause.message : "Could not update the error report.",
      );
    } finally {
      setUpdatingErrorReport(null);
    }
  }

  useEffect(() => {
    if (activeTab !== "error-reports") return;
    void loadErrorReports();
  }, [activeTab, loadErrorReports]);

  async function openGradeDialog(submission: AdminPendingWork) {
    if (!submission.assignment_id) {
      setError("This submission is not linked to an assignment and cannot be graded here.");
      return;
    }
    setLoadingGrade(submission.submission_id);
    setGradeError(null);
    setError(null);
    try {
      const totalScore = await getAdminAssignmentTotalScore(submission.assignment_id);
      setGradeScore("");
      setGradeDialog({ submission, totalScore });
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : "Could not load assignment details.");
    } finally {
      setLoadingGrade(null);
    }
  }

  async function submitGrade(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!gradeDialog || savingGrade) return;
    const score = gradeScore.trim() ? Number(gradeScore) : undefined;
    if (score === undefined) {
      setGradeError("Enter a score before saving this grade.");
      return;
    }
    if (score !== undefined && (!Number.isInteger(score) || score < 0)) {
      setGradeError("Score must be a non-negative whole number.");
      return;
    }
    if (score !== undefined && gradeDialog.totalScore !== null && score > gradeDialog.totalScore) {
      setGradeError(`The score cannot exceed ${gradeDialog.totalScore}.`);
      return;
    }
    setSavingGrade(true);
    setGradeError(null);
    setError(null);
    try {
      await gradeAdminAssignmentSubmission(
        gradeDialog.submission.submission_id,
        score,
      );
      setNotice(`Graded the submission from ${gradeDialog.submission.learner_name}.`);
      setGradeDialog(null);
      await loadData();
    } catch (cause) {
      setGradeError(cause instanceof Error ? cause.message : "Could not grade this submission.");
    } finally {
      setSavingGrade(false);
    }
  }

  const activePage =
    activeTab === "at-risk" ? atRisk : activeTab === "course-health" ? courseHealth : activeTab === "pending-work" ? pendingWork : null;
  const hasNextPage = Boolean(activePage && offset + pageSize < activePage.total);

  if (loading && !atRisk && !courseHealth && !pendingWork) {
    return <PageSkeleton variant="analytics" rows={5} columns={6} />;
  }

  return (
    <div className="mx-auto w-full max-w-[1400px] space-y-6 px-3 pb-20 sm:px-4 md:px-6 lg:px-8">
      <header className="flex flex-wrap items-end justify-between gap-4 pt-2">
        <div>
          <h1 className="flex items-center gap-3 text-2xl font-bold text-foreground sm:text-3xl">
            <BarChart3 className="h-7 w-7 text-primary" aria-hidden="true" />
            Reports &amp; Analytics
          </h1>
          <p className="mt-1 text-sm text-muted-foreground">
            Learner risk, course health, and submissions that need review.
          </p>
        </div>
        <button
          type="button"
          onClick={() => {
            if (activeTab === "error-reports") void loadErrorReports();
            else void loadData();
          }}
          disabled={loading || errorReportsLoading}
          className="inline-flex items-center gap-2 rounded-lg border border-border bg-card px-4 py-2 text-sm font-medium transition hover:bg-secondary disabled:opacity-60"
        >
          <RefreshCw className={`h-4 w-4 ${loading || errorReportsLoading ? "animate-spin" : ""}`} aria-hidden="true" />
          Refresh
        </button>
      </header>

      {error && (
        <div
          role="alert"
          className="rounded-xl border border-destructive/30 bg-destructive/5 p-4 text-sm text-destructive"
        >
          {error}
          {!atRisk && !courseHealth && !pendingWork && (
            <button
              type="button"
              onClick={() => void loadData()}
              className="ml-3 font-semibold underline underline-offset-2"
            >
              Try again
            </button>
          )}
        </div>
      )}
      {errorReportsError && activeTab === "error-reports" && (
        <p role="alert" className="rounded-xl border border-destructive/30 bg-destructive/5 p-4 text-sm text-destructive">
          {errorReportsError}
        </p>
      )}
      {notice && (
        <p
          role="status"
          className="rounded-xl border border-emerald-200 bg-emerald-50 p-3 text-sm text-emerald-800 dark:border-emerald-900 dark:bg-emerald-950/30 dark:text-emerald-300"
        >
          {notice}
        </p>
      )}

      <section aria-label="Actionable analytics totals" className="grid gap-3 sm:grid-cols-3">
        <MetricCard
          label="At-risk learners"
          value={atRisk ? formatNumber(atRisk.total) : "—"}
          detail="Expired, inactive, expiring, or falling behind"
          icon={AlertTriangle}
        />
        <MetricCard
          label="Courses monitored"
          value={courseHealth ? formatNumber(courseHealth.total) : "—"}
          detail="Enrollment, progress, quiz, and rating health"
          icon={BookOpen}
        />
        <MetricCard
          label="Pending submissions"
          value={pendingWork ? formatNumber(pendingWork.total) : "—"}
          detail="Ungraded learner work"
          icon={ClipboardCheck}
        />
      </section>

      <section className="overflow-hidden rounded-xl border border-border bg-card shadow-sm">
        <div className="flex flex-wrap gap-2 border-b border-border p-3" role="tablist">
          {tabs.map((tab) => (
            <button
              key={tab.id}
              type="button"
              role="tab"
              id={`report-tab-${tab.id}`}
              aria-selected={activeTab === tab.id}
              aria-controls="admin-report-panel"
              onClick={() => {
                setActiveTab(tab.id);
                setOffset(0);
              }}
              className={`rounded-lg px-3 py-2 text-sm font-medium transition ${
                activeTab === tab.id
                  ? "bg-primary text-primary-foreground"
                  : "text-muted-foreground hover:bg-secondary"
              }`}
            >
              {tab.label}
            </button>
          ))}
          {activeTab === "at-risk" && (
            <label className="ml-auto flex items-center gap-2 text-xs text-muted-foreground">
              Inactivity threshold
              <select
                value={inactiveDays}
                onChange={(event) => {
                  setOffset(0);
                  setInactiveDays(Number(event.target.value));
                }}
                className="rounded-lg border border-border bg-background px-2 py-1.5 text-sm text-foreground"
              >
                {[7, 14, 30, 60, 90].map((days) => (
                  <option key={days} value={days}>
                    {days} days
                  </option>
                ))}
              </select>
            </label>
          )}
        </div>

        <div
          id="admin-report-panel"
          role="tabpanel"
          aria-labelledby={`report-tab-${activeTab}`}
          className="min-h-64"
        >
          {activeTab === "at-risk" && (
            <div className="overflow-x-auto">
              <table className="w-full min-w-[980px] text-left text-sm">
                <thead className="bg-secondary/50 text-xs uppercase text-muted-foreground">
                  <tr>
                    <th className="px-4 py-3">Learner</th>
                    <th className="px-4 py-3">Course</th>
                    <th className="px-4 py-3">Risk</th>
                    <th className="px-4 py-3">Lesson progress</th>
                    <th className="px-4 py-3">Last activity</th>
                    <th className="px-4 py-3">Expiry</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-border">
                  {atRisk?.results.length ? (
                    atRisk.results.map((learner) => (
                      <tr key={learner.enrollment_id} className="align-top">
                        <td className="px-4 py-3">
                          <div className="font-medium">{learner.learner_name || "Learner"}</div>
                          <a
                            href={`mailto:${learner.email}`}
                            className="mt-1 inline-flex items-center gap-1 text-xs text-primary hover:underline"
                          >
                            <Mail className="h-3 w-3" aria-hidden="true" />
                            {learner.email}
                          </a>
                        </td>
                        <td className="px-4 py-3">
                          <div>{learner.course_title}</div>
                          <div className="mt-1 text-xs text-muted-foreground">
                            Attempt {learner.attempt_number}
                          </div>
                        </td>
                        <td className="px-4 py-3">
                          <span
                            className={`inline-flex rounded-full px-2 py-1 text-xs font-medium ${riskStyle(learner.risk_reason)}`}
                          >
                            {formatRiskReason(learner.risk_reason)}
                          </span>
                        </td>
                        <td className="px-4 py-3">
                          <div className="font-medium">{learner.progress_percent}%</div>
                          <div className="mt-1 text-xs text-muted-foreground">
                            {learner.lessons_completed}/{learner.lessons_total} lessons
                          </div>
                        </td>
                        <td className="px-4 py-3 text-muted-foreground">
                          {formatDate(learner.last_activity_at)}
                        </td>
                        <td className="px-4 py-3 text-muted-foreground">
                          <div>{formatDate(learner.expires_at)}</div>
                          <div className="mt-1 text-xs">
                            {learner.days_until_expiry === null
                              ? "No expiry date"
                              : learner.days_until_expiry < 0
                                ? `${Math.abs(learner.days_until_expiry)} days overdue`
                                : `${learner.days_until_expiry} days remaining`}
                          </div>
                        </td>
                      </tr>
                    ))
                  ) : (
                    <EmptyTableRow columns={6} message="No at-risk learners found." />
                  )}
                </tbody>
              </table>
            </div>
          )}

          {activeTab === "course-health" && (
            <div className="overflow-x-auto">
              <table className="w-full min-w-[1100px] text-left text-sm">
                <thead className="bg-secondary/50 text-xs uppercase text-muted-foreground">
                  <tr>
                    <th className="px-4 py-3">Course</th>
                    <th className="px-4 py-3">Learners</th>
                    <th className="px-4 py-3">Completion</th>
                    <th className="px-4 py-3">Avg progress</th>
                    <th className="px-4 py-3">Quiz pass rate</th>
                    <th className="px-4 py-3">Pending work</th>
                    <th className="px-4 py-3">Rating</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-border">
                  {courseHealth?.results.length ? (
                    courseHealth.results.map((course) => (
                      <tr key={course.course_id} className="align-top">
                        <td className="px-4 py-3">
                          <div className="font-medium">{course.title}</div>
                          <div className="mt-1 text-xs text-muted-foreground">
                            {course.instructor_name || "Instructor"} · {course.status}
                          </div>
                          {course.instructor_email && (
                            <a
                              href={`mailto:${course.instructor_email}`}
                              className="mt-1 inline-flex items-center gap-1 text-xs text-primary hover:underline"
                            >
                              <Mail className="h-3 w-3" aria-hidden="true" />
                              Contact tutor
                            </a>
                          )}
                        </td>
                        <td className="px-4 py-3">
                          <div className="font-medium">
                            {formatNumber(course.learners_enrolled)}
                          </div>
                          <div className="mt-1 text-xs text-muted-foreground">
                            {course.active_enrollments} active · {course.completed_enrollments}{" "}
                            complete
                          </div>
                        </td>
                        <td className="px-4 py-3">{course.completion_rate_percent}%</td>
                        <td className="px-4 py-3">{course.average_progress_percent}%</td>
                        <td className="px-4 py-3">
                          {course.quiz_attempts > 0 ? `${course.quiz_pass_rate_percent}%` : "—"}
                          <div className="mt-1 text-xs text-muted-foreground">
                            {course.quizzes_passed}/{course.quiz_attempts} passed
                          </div>
                        </td>
                        <td className="px-4 py-3">{course.pending_submissions}</td>
                        <td className="px-4 py-3">
                          <span className="font-medium">
                            {course.average_rating.toFixed(1)} / 5
                          </span>
                          <div className="mt-1 text-xs text-muted-foreground">
                            {course.total_ratings} ratings
                          </div>
                        </td>
                      </tr>
                    ))
                  ) : (
                    <EmptyTableRow columns={7} message="No course health data available." />
                  )}
                </tbody>
              </table>
            </div>
          )}

          {activeTab === "pending-work" && (
            <div className="overflow-x-auto">
              <table className="w-full min-w-[1050px] text-left text-sm">
                <thead className="bg-secondary/50 text-xs uppercase text-muted-foreground">
                  <tr>
                    <th className="px-4 py-3">Learner</th>
                    <th className="px-4 py-3">Course &amp; module</th>
                    <th className="px-4 py-3">Waiting</th>
                    <th className="px-4 py-3">Tutor</th>
                    <th className="px-4 py-3">Action</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-border">
                  {pendingWork?.results.length ? (
                    pendingWork.results.map((submission) => (
                      <tr key={submission.submission_id} className="align-top">
                        <td className="px-4 py-3">
                          <div className="font-medium">{submission.learner_name || "Learner"}</div>
                          <a
                            href={`mailto:${submission.learner_email}`}
                            className="mt-1 inline-flex items-center gap-1 text-xs text-primary hover:underline"
                          >
                            <Mail className="h-3 w-3" aria-hidden="true" />
                            {submission.learner_email}
                          </a>
                        </td>
                        <td className="px-4 py-3">
                          <div className="font-medium">{submission.course_title}</div>
                          <div className="mt-1 text-xs text-muted-foreground">
                            {submission.module_title} · Assignment{" "}
                            {submission.assignment_id
                              ? submission.assignment_id.slice(0, 8)
                              : "Unavailable"}
                          </div>
                          <div className="mt-1 text-[10px] text-muted-foreground">
                            Submission {submission.submission_id}
                          </div>
                        </td>
                        <td className="px-4 py-3">
                          <span
                            className={`inline-flex rounded-full px-2 py-1 text-xs font-medium ${priorityStyle(submission.priority)}`}
                          >
                            {submission.priority}
                          </span>
                          <div className="mt-1 text-xs text-muted-foreground">
                            {submission.days_waiting} days · {formatDate(submission.submitted_at)}
                          </div>
                        </td>
                        <td className="px-4 py-3">
                          <div>{submission.instructor_name || "Instructor"}</div>
                          {submission.instructor_email && (
                            <a
                              href={`mailto:${submission.instructor_email}`}
                              className="mt-1 inline-flex items-center gap-1 text-xs text-primary hover:underline"
                            >
                              <Mail className="h-3 w-3" aria-hidden="true" />
                              Contact tutor
                            </a>
                          )}
                        </td>
                        <td className="px-4 py-3">
                          <button
                            type="button"
                            onClick={() => void openGradeDialog(submission)}
                            disabled={
                              !submission.assignment_id || loadingGrade === submission.submission_id
                            }
                            className="inline-flex items-center gap-2 rounded-lg bg-primary px-3 py-2 text-xs font-semibold text-primary-foreground disabled:opacity-50"
                          >
                            <CheckCircle2 className="h-3.5 w-3.5" aria-hidden="true" />
                            {loadingGrade === submission.submission_id ? "Loading…" : "Grade"}
                          </button>
                        </td>
                      </tr>
                    ))
                  ) : (
                    <EmptyTableRow columns={5} message="No pending submissions." />
                  )}
                </tbody>
              </table>
            </div>
          )}
          {activeTab === "error-reports" && (
            <div className="overflow-x-auto">
              <table className="w-full min-w-[1020px] text-left text-sm">
                <thead className="bg-secondary/50 text-xs uppercase text-muted-foreground">
                  <tr>
                    <th className="px-4 py-3">Reported</th>
                    <th className="px-4 py-3">App</th>
                    <th className="px-4 py-3">Page</th>
                    <th className="px-4 py-3">Error</th>
                    <th className="px-4 py-3">Technical details</th>
                    <th className="px-4 py-3">Action</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-border">
                  {errorReportsLoading ? (
                    <EmptyTableRow columns={6} message="Loading error reports…" />
                  ) : errorReports.length ? (
                    errorReports.map((report) => (
                      <tr key={report.id} className="align-top">
                        <td className="whitespace-nowrap px-4 py-3 text-muted-foreground">
                          {formatDate(report.created_at)}
                          <div className="mt-1 text-xs">{report.status}</div>
                        </td>
                        <td className="px-4 py-3 capitalize">{report.application}</td>
                        <td className="max-w-48 break-all px-4 py-3 font-mono text-xs">{report.pathname}</td>
                        <td className="max-w-80 whitespace-normal break-words px-4 py-3">{report.message}</td>
                        <td className="max-w-96 px-4 py-3">
                          {report.stack ? (
                            <details>
                              <summary className="cursor-pointer text-primary">View stack</summary>
                              <pre className="mt-2 max-h-40 overflow-auto whitespace-pre-wrap break-words text-xs text-muted-foreground">
                                {report.stack}
                              </pre>
                            </details>
                          ) : "—"}
                        </td>
                        <td className="px-4 py-3">
                          <div className="flex flex-col items-start gap-2">
                            {report.status === "new" && (
                              <button
                                type="button"
                                onClick={() => void changeErrorReportStatus(report, "triaged")}
                                disabled={updatingErrorReport === report.id}
                                className="rounded-lg border border-border px-3 py-1.5 text-xs font-medium hover:bg-secondary disabled:opacity-60"
                              >
                                {updatingErrorReport === report.id ? "Saving…" : "Mark triaged"}
                              </button>
                            )}
                            {report.status !== "resolved" ? (
                              <button
                                type="button"
                                onClick={() => void changeErrorReportStatus(report, "resolved")}
                                disabled={updatingErrorReport === report.id}
                                className="rounded-lg bg-primary px-3 py-1.5 text-xs font-semibold text-primary-foreground disabled:opacity-60"
                              >
                                {updatingErrorReport === report.id ? "Saving…" : "Resolve"}
                              </button>
                            ) : (
                              <button
                                type="button"
                                onClick={() => void changeErrorReportStatus(report, "new")}
                                disabled={updatingErrorReport === report.id}
                                className="rounded-lg border border-border px-3 py-1.5 text-xs font-medium hover:bg-secondary disabled:opacity-60"
                              >
                                {updatingErrorReport === report.id ? "Saving…" : "Reopen"}
                              </button>
                            )}
                          </div>
                        </td>
                      </tr>
                    ))
                  ) : (
                    <EmptyTableRow columns={6} message="No user-submitted error reports." />
                  )}
                </tbody>
              </table>
            </div>
          )}
        </div>

        <footer className="flex flex-wrap items-center justify-between gap-3 border-t border-border px-4 py-3">
          <p className="text-xs text-muted-foreground">
            {activeTab === "error-reports"
              ? `Showing latest ${formatNumber(errorReports.length)} error reports`
              : activePage
              ? `Showing ${activePage.total === 0 ? 0 : offset + 1}–${Math.min(offset + pageSize, activePage.total)} of ${formatNumber(activePage.total)}`
              : "Loading analytics…"}
          </p>
          <div className="flex gap-2">
            <button
              type="button"
              onClick={() => setOffset((current) => Math.max(0, current - pageSize))}
              disabled={activeTab === "error-reports" || offset === 0 || loading}
              className="rounded-lg border border-border px-3 py-1.5 text-xs font-medium disabled:opacity-50"
            >
              Previous
            </button>
            <button
              type="button"
              onClick={() => setOffset((current) => current + pageSize)}
              disabled={activeTab === "error-reports" || !hasNextPage || loading}
              className="rounded-lg border border-border px-3 py-1.5 text-xs font-medium disabled:opacity-50"
            >
              Next
            </button>
          </div>
        </footer>
      </section>

      {gradeDialog && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4"
          role="presentation"
          onMouseDown={(event) => {
            if (event.target === event.currentTarget && !savingGrade) setGradeDialog(null);
          }}
        >
          <form
            role="dialog"
            aria-modal="true"
            aria-labelledby="grade-dialog-title"
            onSubmit={(event) => void submitGrade(event)}
            className="w-full max-w-md space-y-4 rounded-2xl border border-border bg-card p-5 shadow-xl"
          >
            <div>
              <h2 id="grade-dialog-title" className="text-lg font-semibold">
                Grade submission
              </h2>
              <p className="mt-1 text-sm text-muted-foreground">
                {gradeDialog.submission.learner_name} · {gradeDialog.submission.course_title}
              </p>
            </div>
            <label className="block space-y-1.5 text-sm font-medium">
              <span>
                Score
                {gradeDialog.totalScore !== null ? ` (max ${gradeDialog.totalScore})` : ""}
              </span>
              <input
                type="number"
                min={0}
                max={gradeDialog.totalScore ?? undefined}
                step={1}
                value={gradeScore}
                onChange={(event) => setGradeScore(event.target.value)}
                required
                className="w-full rounded-lg border border-border bg-background px-3 py-2"
              />
            </label>
            <p className="text-xs text-muted-foreground">
              XP is awarded using the administrator-configured assignment review setting.
            </p>
            {gradeError && (
              <p role="alert" className="text-sm text-destructive">
                {gradeError}
              </p>
            )}
            <p className="text-xs text-muted-foreground">
              Saving a grade applies the current administrator-configured XP reward.
            </p>
            {gradeDialog.totalScore === null && (
              <p className="text-xs text-muted-foreground">
                This assignment has no maximum score configured.
              </p>
            )}
            <div className="flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setGradeDialog(null)}
                disabled={savingGrade}
                className="rounded-lg border border-border px-4 py-2 text-sm font-medium"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={savingGrade}
                className="inline-flex items-center gap-2 rounded-lg bg-primary px-4 py-2 text-sm font-semibold text-primary-foreground disabled:opacity-50"
              >
                {savingGrade && <Clock3 className="h-4 w-4 animate-spin" aria-hidden="true" />}
                {savingGrade ? "Saving…" : "Save grade"}
              </button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
}
