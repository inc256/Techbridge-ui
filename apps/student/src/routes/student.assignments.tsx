import { createFileRoute } from "@tanstack/react-router";
import { AlertCircle, EllipsisVertical, FileText } from "lucide-react";
import { useEffect, useState } from "react";
import { StudentPageSkeleton } from "@/components/student-page-skeleton";
import {
  getAssignmentSubmissionDownloadUrl,
  getAssignmentSubmissions,
  getCourseModules,
  getModuleAssignments,
  getMyEnrollments,
  uploadAssignmentSubmission,
} from "@/lib/api";
export const Route = createFileRoute("/student/assignments")({
  component: Assignments,
  pendingComponent: () => <StudentPageSkeleton variant="assignments" />,
});

type AssignmentStatus = "pending" | "submitted" | "assessed" | "declined";
type AssignmentTab = "all" | "completed" | "assessed";

interface AssignmentWithStatus {
  id: string;
  title: string;
  course: string;
  due: string;
  status: AssignmentStatus;
  type: string;
  description?: string;
  submissionId?: string;
  score?: number | null;
  totalScore?: number | null;
  passMark: number;
  canResubmit: boolean;
}

function getTimeLeft(due: string) {
  if (!due || due.toLowerCase() === "tbd") {
    return { label: "DUE DATE: TBD", expired: false };
  }

  const dueTime = new Date(due).getTime();
  if (!Number.isFinite(dueTime)) {
    return { label: `DUE: ${due}`, expired: false };
  }

  const difference = dueTime - Date.now();
  const totalMinutes = Math.floor(Math.abs(difference) / 60_000);
  const days = Math.floor(totalMinutes / 1440);
  const hours = Math.floor((totalMinutes % 1440) / 60);
  const minutes = totalMinutes % 60;
  const parts = [
    days ? `${days} DAY${days === 1 ? "" : "S"}` : "",
    hours ? `${hours} HR` : "",
    minutes || (!days && !hours) ? `${minutes} MIN` : "",
  ].filter(Boolean);

  return {
    label: `TIME LEFT: ${difference < 0 ? "-" : ""}${parts.join(" ")}`,
    expired: difference < 0,
  };
}

function normalizeStatus(
  rawStatus: unknown,
  hasSubmission: boolean,
  score: unknown,
): AssignmentStatus {
  const status = String(rawStatus ?? "").toLowerCase();
  if (
    status.includes("assess") ||
    status.includes("graded") ||
    (score !== undefined && score !== null && score !== "")
  )
    return "assessed";
  if (status.includes("declin") || status.includes("reject")) return "declined";
  if (status.includes("submit") || hasSubmission) return "submitted";
  return "pending";
}

function DocumentThumbnail() {
  return (
    <div
      className="flex h-[85px] w-[65px] shrink-0 flex-col gap-[3px] overflow-hidden rounded border border-gray-300 bg-white p-1.5 sm:h-20 sm:w-[60px] sm:p-1"
      aria-hidden="true"
    >
      <span className="mb-[2px] h-[2px] w-3/5 rounded bg-blue-400 sm:bg-blue-600" />
      <span className="h-[2px] w-full rounded bg-gray-400" />
      <span className="h-[2px] w-full rounded bg-gray-400" />
      <span className="h-[2px] w-[70%] rounded bg-gray-400" />
      <span className="h-[2px] w-full rounded bg-gray-400" />
      <span className="h-[2px] w-2/5 rounded bg-gray-400" />
      <span className="h-[2px] w-full rounded bg-gray-400" />
      <span className="h-[2px] w-[70%] rounded bg-gray-400" />
      <span className="h-[2px] w-full rounded bg-gray-400" />
    </div>
  );
}

function Assignments() {
  const [assignments, setAssignments] = useState<AssignmentWithStatus[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [activeTab, setActiveTab] = useState<AssignmentTab>("all");
  const [submittingId, setSubmittingId] = useState<string | null>(null);
  const [selectedFiles, setSelectedFiles] = useState<Record<string, File | undefined>>({});
  const [openingSubmissionId, setOpeningSubmissionId] = useState<string | null>(null);

  useEffect(() => {
    let active = true;
    setLoading(true);
    setError(null);

    (async () => {
      try {
        const enrollments = await getMyEnrollments();
        const courses = (Array.isArray(enrollments) ? enrollments : [])
          .map((enrollment: any) => enrollment?.course)
          .filter(Boolean);

        const moduleGroups = await Promise.all(
          courses.map(async (course: any) => {
            try {
              const modules = await getCourseModules(course.id);
              return { course, modules: Array.isArray(modules) ? modules : [] };
            } catch {
              return { course, modules: [] };
            }
          }),
        );

        const assignmentGroups = await Promise.all(
          moduleGroups.flatMap(({ course, modules }) =>
            modules.map(async (module: any) => {
              try {
                const moduleAssignments = await getModuleAssignments(module.id);
                return {
                  course,
                  module,
                  assignments: Array.isArray(moduleAssignments) ? moduleAssignments : [],
                };
              } catch {
                return { course, module, assignments: [] };
              }
            }),
          ),
        );

        const flattened = assignmentGroups.flatMap(
          ({ course, module, assignments: moduleAssignments }) =>
            moduleAssignments.map((assignment: any) => ({ course, module, assignment })),
        );

        const withSubmissions = await Promise.all(
          flattened.map(async ({ course, module, assignment }) => {
            const id = String(assignment?.id ?? "");
            let submissions: any[] = [];
            try {
              submissions = await getAssignmentSubmissions(id);
            } catch {
              submissions = [];
            }
            const latestSubmission = Array.isArray(submissions) ? submissions[0] : null;
            const score = latestSubmission ? latestSubmission.score : assignment?.score;
            const totalScore =
              assignment?.total_score ??
              latestSubmission?.total_score ??
              latestSubmission?.total_score_possible;
            const numericScore = score == null ? null : Number(score);
            const numericTotalScore = totalScore == null ? null : Number(totalScore);
            const rawPassMark = Number(assignment?.pass_mark ?? 50);
            const passMark = Number.isFinite(rawPassMark) ? rawPassMark : 50;
            const status = normalizeStatus(
              latestSubmission?.status ?? assignment?.status,
              Boolean(latestSubmission),
              score,
            );
            return {
              id,
              title: String(assignment?.title ?? assignment?.name ?? "Assignment"),
              course: String(course?.title ?? "Course"),
              due: String(assignment?.due_date ?? assignment?.due ?? assignment?.deadline ?? "TBD"),
              status,
              type: String(module?.title ?? assignment?.module_title ?? "Module"),
              description: assignment?.questions ? String(assignment.questions) : undefined,
              submissionId: latestSubmission?.id ? String(latestSubmission.id) : undefined,
              score: numericScore,
              totalScore: numericTotalScore,
              passMark,
              canResubmit:
                status === "assessed" &&
                numericScore !== null &&
                numericTotalScore !== null &&
                Number.isFinite(numericScore) &&
                Number.isFinite(numericTotalScore) &&
                numericTotalScore > 0 &&
                (numericScore / numericTotalScore) * 100 < passMark,
            } satisfies AssignmentWithStatus;
          }),
        );

        if (active) setAssignments(withSubmissions);
      } catch (cause) {
        if (active) {
          setError(cause instanceof Error ? cause.message : "Could not load assignments.");
          setAssignments([]);
        }
      } finally {
        if (active) setLoading(false);
      }
    })();

    return () => {
      active = false;
    };
  }, []);

  const completedCount = assignments.filter(
    (assignment) => assignment.status === "submitted",
  ).length;
  const assessedCount = assignments.filter((assignment) => assignment.status === "assessed").length;
  const tabs: { key: AssignmentTab; label: string; count: number }[] = [
    { key: "all", label: "All Assignments", count: assignments.length },
    { key: "completed", label: "Completed", count: completedCount },
    { key: "assessed", label: "Assessed", count: assessedCount },
  ];
  const visibleAssignments = assignments.filter(
    (assignment) =>
      activeTab === "all" ||
      (activeTab === "completed" && assignment.status === "submitted") ||
      (activeTab === "assessed" && assignment.status === "assessed"),
  );

  async function handleSubmit(assignmentId: string) {
    const file = selectedFiles[assignmentId];
    if (!file) {
      setError("Choose a file before submitting the assignment.");
      return;
    }
    setSubmittingId(assignmentId);
    setError(null);
    try {
      const response = await uploadAssignmentSubmission(assignmentId, file);
      const submission = response?.submission ?? response;
      setAssignments((current) =>
        current.map((assignment) =>
          assignment.id === assignmentId &&
          (assignment.status === "pending" || assignment.canResubmit)
            ? {
                ...assignment,
                status: "submitted",
                submissionId: String(submission?.id ?? ""),
                score: null,
                canResubmit: false,
              }
            : assignment,
        ),
      );
      setSelectedFiles((current) => ({ ...current, [assignmentId]: undefined }));
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : "Could not submit assignment.");
    } finally {
      setSubmittingId(null);
    }
  }

  async function openSubmission(submissionId: string) {
    const popup = window.open("about:blank", "_blank");
    if (popup) popup.opener = null;
    setOpeningSubmissionId(submissionId);
    setError(null);
    try {
      const url = await getAssignmentSubmissionDownloadUrl(submissionId);
      if (popup) popup.location.href = url;
      else setError("Allow pop-ups to open your submitted file.");
    } catch (cause) {
      popup?.close();
      setError(cause instanceof Error ? cause.message : "Could not open the submitted file.");
    } finally {
      setOpeningSubmissionId(null);
    }
  }

  if (loading) return <StudentPageSkeleton variant="assignments" />;

  return (
    <div className="mx-auto w-full max-w-[700px] px-2 sm:max-w-[1200px] sm:px-0">
      <div
        className="mb-6 flex justify-center overflow-x-auto border-b border-gray-200 dark:border-border"
        role="group"
        aria-label="Assignment status"
      >
        <div className="flex w-full items-center justify-center gap-0 sm:w-auto sm:gap-12 lg:gap-24">
          {tabs.map((tab) => (
            <button
              key={tab.key}
              type="button"
              aria-pressed={activeTab === tab.key}
              onClick={() => setActiveTab(tab.key)}
              className={`relative flex-1 whitespace-nowrap px-1 pb-3 pt-1 text-[14px] font-medium transition-colors sm:flex-none sm:px-0 sm:pb-4 sm:text-base ${
                activeTab === tab.key
                  ? "font-semibold text-[#013a23] after:absolute after:-bottom-px after:left-1/2 after:h-[3px] after:w-[60px] after:-translate-x-1/2 after:rounded-t after:bg-[#013a23] dark:text-emerald-300 dark:after:bg-emerald-300 sm:after:inset-x-0 sm:after:left-0 sm:after:w-auto sm:after:translate-x-0"
                  : "text-gray-500 hover:text-gray-800 dark:text-muted-foreground dark:hover:text-foreground"
              }`}
            >
              {tab.key === "all" ? (
                <>
                  <span className="sm:hidden">All ({tab.count})</span>
                  <span className="hidden sm:inline">
                    {tab.label} ({tab.count})
                  </span>
                </>
              ) : (
                `${tab.label} (${tab.count})`
              )}
            </button>
          ))}
        </div>
      </div>

      {error && (
        <p
          role="alert"
          className="mb-4 flex items-center gap-2 rounded-xl border border-destructive/30 bg-destructive/5 p-4 text-sm text-destructive"
        >
          <AlertCircle className="h-4 w-4" />
          {error}
        </p>
      )}

      {!loading && visibleAssignments.length === 0 ? (
        <div className="rounded-xl border border-gray-200 bg-card px-6 py-14 text-center">
          <FileText className="mx-auto h-9 w-9 text-muted-foreground" aria-hidden="true" />
          <h1 className="mt-3 text-lg font-semibold text-foreground">No assignments found</h1>
          <p className="mt-1 text-sm text-muted-foreground">
            {activeTab === "all"
              ? "Assignments from your enrolled course modules will appear here."
              : "There are no assignments in this section yet."}
          </p>
        </div>
      ) : null}

      {!loading && visibleAssignments.length > 0 && (
        <div className="flex flex-col gap-3 sm:gap-4">
          {visibleAssignments.map((assignment) => {
            const due = getTimeLeft(assignment.due);
            const canSubmit = assignment.status === "pending" || assignment.canResubmit;
            const actionLabel =
              canSubmit
                ? submittingId === assignment.id
                  ? "Submitting..."
                  : assignment.canResubmit
                    ? "Resubmit"
                    : "Submit"
                : assignment.status === "declined"
                  ? "Declined"
                  : assignment.status === "assessed"
                    ? "Assessed"
                    : "Submitted";
            const actionClass =
              canSubmit
                ? "bg-[#013a23] text-white hover:bg-[#024b2e]"
                : assignment.status === "declined"
                  ? "bg-[#ff0000] text-white"
                  : "border-2 border-[#013a23] bg-transparent text-[#013a23] dark:border-emerald-300 dark:text-emerald-300";

            return (
              <article
                key={assignment.id}
                className="flex flex-wrap items-center gap-4 rounded-xl border border-gray-200 bg-card px-4 py-4 transition-shadow hover:shadow-md dark:border-border sm:gap-5 sm:px-5"
              >
                <DocumentThumbnail />
                <div className="flex min-w-0 flex-1 flex-col justify-center sm:min-w-[180px]">
                  <h2 className="mb-1 text-base font-bold text-foreground sm:text-lg">
                    {assignment.course || "Course"}
                  </h2>
                  <p
                    className={`mb-2 text-sm ${
                      assignment.status === "submitted"
                        ? "text-muted-foreground sm:text-blue-600 sm:underline dark:sm:text-blue-400"
                        : "text-muted-foreground"
                    }`}
                  >
                    {assignment.type}: {assignment.title}
                  </p>
                  {assignment.description && (
                    <p className="mb-2 text-xs text-muted-foreground line-clamp-2">
                      {assignment.description}
                    </p>
                  )}
                  {assignment.status === "assessed" && assignment.score != null && (
                    <p
                      className={`mb-2 text-sm font-semibold ${
                        assignment.canResubmit
                          ? "text-destructive"
                          : "text-emerald-700 dark:text-emerald-300"
                      }`}
                    >
                      Score: {assignment.score}
                      {assignment.totalScore != null && assignment.totalScore > 0
                        ? ` / ${assignment.totalScore} (${Math.round((assignment.score / assignment.totalScore) * 100)}%)`
                        : ""}
                      {assignment.canResubmit ? ` · ${assignment.passMark}% required to pass` : ""}
                    </p>
                  )}
                  {assignment.status === "assessed" &&
                    assignment.score != null &&
                    (!assignment.totalScore || assignment.totalScore <= 0) && (
                      <p className="mb-2 text-sm text-destructive">
                        Maximum marks are missing. Contact your tutor so your {assignment.passMark}% pass result can be verified.
                      </p>
                    )}
                  {assignment.submissionId && (
                    <button
                      type="button"
                      onClick={() => void openSubmission(assignment.submissionId!)}
                      disabled={openingSubmissionId === assignment.submissionId}
                      className="mb-2 self-start text-xs font-medium text-blue-700 underline disabled:opacity-60 dark:text-blue-300"
                    >
                      {openingSubmissionId === assignment.submissionId
                        ? "Opening file..."
                        : "View submitted file"}
                    </button>
                  )}
                  <span
                    className={`inline-flex self-start rounded px-2.5 py-1.5 text-[10px] font-bold uppercase tracking-wide sm:text-xs ${
                      due.expired
                        ? "bg-red-100 text-red-700 dark:bg-red-950 dark:text-red-300"
                        : "bg-green-100 text-green-700 dark:bg-emerald-950 dark:text-emerald-300"
                    }`}
                  >
                    {due.label}
                  </span>
                </div>
                <div className="mt-2.5 flex w-full items-center justify-end gap-3 sm:mt-0 sm:w-auto sm:gap-4">
                  {canSubmit && (
                    <label className="max-w-[200px] text-xs text-muted-foreground">
                      <span className="sr-only">Choose assignment file</span>
                      <input
                        type="file"
                        accept=".pdf,.doc,.docx,.ppt,.pptx,.xls,.xlsx,.txt,.jpg,.jpeg,.png,.zip"
                        onChange={(event) => {
                          const file = event.currentTarget.files?.[0];
                          setSelectedFiles((current) => ({
                            ...current,
                            [assignment.id]: file,
                          }));
                        }}
                        className="block w-full text-xs file:mr-2 file:rounded-md file:border-0 file:bg-gray-100 file:px-2 file:py-1.5 file:text-xs file:font-medium file:text-gray-700"
                      />
                      {selectedFiles[assignment.id]?.name ?? "Select a file"}
                    </label>
                  )}
                  <button
                    type="button"
                    disabled={
                      !canSubmit ||
                      submittingId === assignment.id ||
                      !selectedFiles[assignment.id]
                    }
                    onClick={() => void handleSubmit(assignment.id)}
                    className={`min-w-[110px] rounded-md px-4 py-2.5 text-sm font-semibold transition-colors disabled:cursor-default sm:min-w-[160px] sm:rounded-lg sm:px-6 sm:py-3 sm:text-base ${actionClass}`}
                  >
                    {actionLabel}
                  </button>
                  <span
                    className="grid h-9 w-7 shrink-0 place-items-center text-foreground"
                    aria-hidden="true"
                  >
                    <EllipsisVertical className="h-5 w-5" />
                  </span>
                </div>
              </article>
            );
          })}
        </div>
      )}
    </div>
  );
}

export default Assignments;
