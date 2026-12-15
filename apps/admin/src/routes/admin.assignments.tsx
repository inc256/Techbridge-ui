import { createFileRoute } from "@tanstack/react-router";
import { useCallback, useEffect, useMemo, useState, type FormEvent } from "react";
import {
  AlertCircle,
  CheckCircle2,
  ClipboardList,
  Download,
  Plus,
  RefreshCw,
  Search,
} from "lucide-react";
import { PageSkeleton } from "@/components/ui/page-skeleton";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { apiRequest } from "@/lib/api";

export const Route = createFileRoute("/admin/assignments")({
  component: AdminAssignments,
});

type Course = { id: string; title: string };
type Module = { id: string; title: string };
type AssignmentRecord = {
  id: string;
  title?: string;
  questions?: string;
  total_score?: number | null;
};
type Submission = {
  id: string;
  user_id: string;
  user_name?: string;
  upload_url: string;
  score: number | null;
  xp_value: number;
  created_at?: string;
};
type ManagedAssignment = AssignmentRecord & {
  title: string;
  instructions: string;
  courseId: string;
  courseTitle: string;
  moduleTitle: string;
  submissions: Submission[];
};

function getResults<T>(response: { results?: T[] } | T[]): T[] {
  return Array.isArray(response) ? response : (response.results ?? []);
}

function AdminAssignments() {
  const [courses, setCourses] = useState<Course[]>([]);
  const [modulesByCourse, setModulesByCourse] = useState<Record<string, Module[]>>({});
  const [assignments, setAssignments] = useState<ManagedAssignment[]>([]);
  const [courseId, setCourseId] = useState("");
  const [moduleId, setModuleId] = useState("");
  const [title, setTitle] = useState("");
  const [instructions, setInstructions] = useState("");
  const [totalScore, setTotalScore] = useState("");
  const [query, setQuery] = useState("");
  const [expandedId, setExpandedId] = useState<string | null>(null);
  const [showCreateForm, setShowCreateForm] = useState(false);
  const [scores, setScores] = useState<Record<string, string>>({});
  const [xpValues, setXpValues] = useState<Record<string, string>>({});
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [gradingId, setGradingId] = useState<string | null>(null);
  const [openingId, setOpeningId] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);

  const loadAssignments = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const courseList = getResults(
        await apiRequest<{ results?: Course[] } | Course[]>("/courses/"),
      );
      const courseGroups = await Promise.all(
        courseList.map(async (course) => {
          const moduleResults = getResults(
            await apiRequest<{ results?: Module[] } | Module[]>(
              `/courses/${encodeURIComponent(course.id)}/modules/`,
            ),
          );
          return { course, modules: moduleResults };
        }),
      );
      setCourses(courseList);
      setModulesByCourse(
        Object.fromEntries(courseGroups.map(({ course, modules }) => [course.id, modules])),
      );

      const assignmentGroups = await Promise.all(
        courseGroups.flatMap(({ course, modules }) =>
          modules.map(async (module) => {
            const moduleAssignments = getResults(
              await apiRequest<{ results?: AssignmentRecord[] } | AssignmentRecord[]>(
                `/modules/${encodeURIComponent(module.id)}/assignments/`,
              ),
            );
            return { course, module, assignments: moduleAssignments };
          }),
        ),
      );
      const hydrated = await Promise.all(
        assignmentGroups.flatMap(({ course, module, assignments: moduleAssignments }) =>
          moduleAssignments.map(async (assignment) => {
            const submissionResults = getResults(
              await apiRequest<{ results?: Submission[] } | Submission[]>(
                `/assignments/${encodeURIComponent(assignment.id)}/submissions/`,
              ),
            );
            return {
              ...assignment,
              title: assignment.title || "Assignment",
              instructions: assignment.questions || "",
              courseId: course.id,
              courseTitle: course.title,
              moduleTitle: module.title,
              submissions: submissionResults,
            };
          }),
        ),
      );
      setAssignments(hydrated);
      setCourseId((current) => current || courseList[0]?.id || "");
      setModuleId((current) => current || courseGroups[0]?.modules[0]?.id || "");
    } catch (loadError) {
      setAssignments([]);
      setError(loadError instanceof Error ? loadError.message : "Could not load assignments.");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void loadAssignments();
  }, [loadAssignments]);

  const selectedModules = modulesByCourse[courseId] ?? [];
  const filteredAssignments = useMemo(() => {
    const normalized = query.trim().toLowerCase();
    if (!normalized) return assignments;
    return assignments.filter((assignment) =>
      [
        assignment.title,
        assignment.courseTitle,
        assignment.moduleTitle,
        assignment.instructions,
      ].some((value) => value.toLowerCase().includes(normalized)),
    );
  }, [assignments, query]);
  const submissionCount = assignments.reduce(
    (count, assignment) => count + assignment.submissions.length,
    0,
  );
  const pendingCount = assignments.reduce(
    (count, assignment) =>
      count + assignment.submissions.filter((submission) => submission.score == null).length,
    0,
  );

  async function createAssignment(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!courseId || !moduleId) {
      setError("Choose a course and module before creating an assignment.");
      return;
    }
    const parsedTotal = totalScore.trim() ? Number(totalScore) : null;
    if (parsedTotal !== null && (!Number.isInteger(parsedTotal) || parsedTotal < 0)) {
      setError("Maximum marks must be a non-negative whole number.");
      return;
    }
    setSaving(true);
    setError(null);
    setNotice(null);
    try {
      await apiRequest(`/modules/${encodeURIComponent(moduleId)}/assignments/`, {
        method: "POST",
        body: JSON.stringify({
          title: title.trim(),
          questions: instructions.trim(),
          total_score: parsedTotal,
        }),
      });
      setTitle("");
      setInstructions("");
      setTotalScore("");
      setShowCreateForm(false);
      setNotice("Assignment created.");
      await loadAssignments();
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : "Could not create assignment.");
    } finally {
      setSaving(false);
    }
  }

  async function openSubmission(submissionId: string) {
    const popup = window.open("about:blank", "_blank");
    if (popup) popup.opener = null;
    setOpeningId(submissionId);
    setError(null);
    try {
      const response = await apiRequest<{ download_url?: string }>(
        `/assignment-submissions/${encodeURIComponent(submissionId)}/download/`,
      );
      if (!response.download_url) {
        throw new Error("The API did not return a submission download URL.");
      }
      if (popup) popup.location.href = response.download_url;
      else setError("Allow pop-ups to open the submitted file.");
    } catch (cause) {
      popup?.close();
      setError(cause instanceof Error ? cause.message : "Could not open the submitted file.");
    } finally {
      setOpeningId(null);
    }
  }

  async function gradeSubmission(assignment: ManagedAssignment, submission: Submission) {
    const scoreText =
      scores[submission.id] ?? (submission.score == null ? "" : String(submission.score));
    const xpText = xpValues[submission.id] ?? String(submission.xp_value ?? 0);
    const score = scoreText.trim() ? Number(scoreText) : undefined;
    const xpValue = xpText.trim() ? Number(xpText) : undefined;
    if (score === undefined && xpValue === undefined) {
      setError("Enter a score or XP reward; leave a field blank to keep its current value.");
      return;
    }
    if (score !== undefined && (!Number.isInteger(score) || score < 0)) {
      setError("Score must be a non-negative whole number.");
      return;
    }
    if (score !== undefined && assignment.total_score != null && score > assignment.total_score) {
      setError(`Score cannot exceed ${assignment.total_score}.`);
      return;
    }
    if (xpValue !== undefined && (!Number.isInteger(xpValue) || xpValue < 0)) {
      setError("XP reward must be a non-negative whole number.");
      return;
    }
    setGradingId(submission.id);
    setError(null);
    try {
      const response = await apiRequest<{ submission?: Partial<Submission> }>(
        `/assignment-submissions/${encodeURIComponent(submission.id)}/`,
        {
          method: "PATCH",
          body: JSON.stringify({
            ...(score === undefined ? {} : { score }),
            ...(xpValue === undefined ? {} : { xp_value: xpValue }),
          }),
        },
      );
      const reviewed = response.submission ?? {};
      setAssignments((current) =>
        current.map((item) =>
          item.id === assignment.id
            ? {
                ...item,
                submissions: item.submissions.map((entry) =>
                  entry.id === submission.id
                    ? {
                        ...entry,
                        ...reviewed,
                        score:
                          reviewed.score !== undefined
                            ? reviewed.score
                            : (score ?? entry.score),
                        xp_value:
                          reviewed.xp_value !== undefined
                            ? reviewed.xp_value
                            : (xpValue ?? entry.xp_value),
                      }
                    : entry,
                ),
              }
            : item,
        ),
      );
      setNotice("Grade saved.");
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : "Could not save this grade.");
    } finally {
      setGradingId(null);
    }
  }

  if (loading) {
    return <PageSkeleton rows={4} />;
  }

  return (
    <div className="mx-auto max-w-7xl space-y-6 px-3 pb-20 sm:px-4 md:px-6 lg:px-8">
      <header className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
        <div>
          <h1 className="text-2xl font-bold text-gray-900 dark:text-white">Assignments</h1>
          <p className="mt-1 text-sm text-gray-500 dark:text-gray-400">
            Add assignments to any course module, review learner uploads, and award marks.
          </p>
        </div>
        <div className="flex gap-2">
          <button
            type="button"
            onClick={() => void loadAssignments()}
            className="inline-flex items-center gap-2 rounded-lg border border-gray-200 px-3 py-2 text-sm font-medium text-gray-700 hover:bg-gray-50 dark:border-gray-700 dark:text-gray-200 dark:hover:bg-gray-800"
          >
            <RefreshCw className="h-4 w-4" /> Refresh
          </button>
          <button
            type="button"
            onClick={() => setShowCreateForm((open) => !open)}
            className="inline-flex items-center gap-2 rounded-lg bg-blue-600 px-3 py-2 text-sm font-semibold text-white hover:bg-blue-700"
          >
            <Plus className="h-4 w-4" /> Create assignment
          </button>
        </div>
      </header>

      {error && (
        <Alert variant="error">
          <AlertCircle aria-hidden="true" />
          <AlertDescription>{error}</AlertDescription>
        </Alert>
      )}
      {notice && (
        <Alert variant="success" role="status">
          <CheckCircle2 aria-hidden="true" />
          <AlertDescription>{notice}</AlertDescription>
        </Alert>
      )}

      <section className="grid gap-3 sm:grid-cols-3">
        <div className="rounded-xl border border-gray-200 bg-white p-4 dark:border-gray-700 dark:bg-gray-800">
          <p className="text-2xl font-bold text-gray-900 dark:text-white">{assignments.length}</p>
          <p className="text-sm text-gray-500">Assignments</p>
        </div>
        <div className="rounded-xl border border-gray-200 bg-white p-4 dark:border-gray-700 dark:bg-gray-800">
          <p className="text-2xl font-bold text-blue-600">{submissionCount}</p>
          <p className="text-sm text-gray-500">Learner uploads</p>
        </div>
        <div className="rounded-xl border border-gray-200 bg-white p-4 dark:border-gray-700 dark:bg-gray-800">
          <p className="text-2xl font-bold text-amber-600">{pendingCount}</p>
          <p className="text-sm text-gray-500">Awaiting marks</p>
        </div>
      </section>

      {showCreateForm && (
        <form
          onSubmit={(event) => void createAssignment(event)}
          className="space-y-4 rounded-xl border border-gray-200 bg-white p-5 dark:border-gray-700 dark:bg-gray-800"
        >
          <h2 className="text-lg font-semibold text-gray-900 dark:text-white">New assignment</h2>
          <div className="grid gap-4 sm:grid-cols-3">
            <label className="text-sm font-medium text-gray-700 dark:text-gray-200">
              Course
              <select
                value={courseId}
                onChange={(event) => {
                  const nextCourseId = event.currentTarget.value;
                  setCourseId(nextCourseId);
                  setModuleId(modulesByCourse[nextCourseId]?.[0]?.id ?? "");
                }}
                required
                className="mt-1 w-full rounded-lg border border-gray-300 bg-white px-3 py-2 text-gray-900"
              >
                {courses.map((course) => (
                  <option key={course.id} value={course.id}>{course.title}</option>
                ))}
              </select>
            </label>
            <label className="text-sm font-medium text-gray-700 dark:text-gray-200">
              Module
              <select
                value={moduleId}
                onChange={(event) => setModuleId(event.currentTarget.value)}
                required
                disabled={!selectedModules.length}
                className="mt-1 w-full rounded-lg border border-gray-300 bg-white px-3 py-2 text-gray-900 disabled:opacity-50"
              >
                {selectedModules.map((module) => (
                  <option key={module.id} value={module.id}>{module.title}</option>
                ))}
              </select>
            </label>
            <label className="text-sm font-medium text-gray-700 dark:text-gray-200">
              Maximum marks (optional)
              <input
                type="number"
                min="0"
                step="1"
                value={totalScore}
                onChange={(event) => setTotalScore(event.target.value)}
                className="mt-1 w-full rounded-lg border border-gray-300 bg-white px-3 py-2 text-gray-900"
              />
            </label>
          </div>
          <label className="block text-sm font-medium text-gray-700 dark:text-gray-200">
            Assignment title
            <input
              value={title}
              onChange={(event) => setTitle(event.target.value)}
              maxLength={200}
              required
              className="mt-1 w-full rounded-lg border border-gray-300 bg-white px-3 py-2 text-gray-900"
            />
          </label>
          <label className="block text-sm font-medium text-gray-700 dark:text-gray-200">
            Instructions
            <textarea
              value={instructions}
              onChange={(event) => setInstructions(event.target.value)}
              rows={4}
              required
              className="mt-1 w-full rounded-lg border border-gray-300 bg-white px-3 py-2 text-gray-900"
            />
          </label>
          <div className="flex justify-end gap-2">
            <button type="button" onClick={() => setShowCreateForm(false)} className="rounded-lg border px-4 py-2 text-sm">
              Cancel
            </button>
            <button
              type="submit"
              disabled={saving || !courses.length || !moduleId}
              className="rounded-lg bg-blue-600 px-4 py-2 text-sm font-medium text-white disabled:opacity-50"
            >
              {saving ? "Creating..." : "Create assignment"}
            </button>
          </div>
        </form>
      )}

      <section className="space-y-3">
        <label className="relative block max-w-lg">
          <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-gray-400" />
          <input
            value={query}
            onChange={(event) => setQuery(event.target.value)}
            placeholder="Search assignments and courses"
            className="w-full rounded-lg border border-gray-200 bg-white py-2 pl-9 pr-3 text-sm dark:border-gray-700 dark:bg-gray-800 dark:text-white"
          />
        </label>
        {!filteredAssignments.length ? (
          <div className="rounded-xl border border-dashed border-gray-300 p-10 text-center text-sm text-gray-500 dark:border-gray-700">
            <ClipboardList className="mx-auto mb-2 h-6 w-6" />
            {query ? "No assignments match your search." : "No assignments have been created yet."}
          </div>
        ) : (
          <div className="space-y-3">
            {filteredAssignments.map((assignment) => (
              <article key={assignment.id} className="overflow-hidden rounded-xl border border-gray-200 bg-white dark:border-gray-700 dark:bg-gray-800">
                <button
                  type="button"
                  onClick={() =>
                    setExpandedId((current) => current === assignment.id ? null : assignment.id)
                  }
                  className="flex w-full items-center justify-between gap-4 p-4 text-left"
                >
                  <span className="min-w-0">
                    <span className="block truncate font-semibold text-gray-900 dark:text-white">{assignment.title}</span>
                    <span className="text-sm text-gray-500">{assignment.courseTitle} · {assignment.moduleTitle}</span>
                  </span>
                  <span className="shrink-0 text-sm text-gray-500">
                    {assignment.submissions.length} submissions
                    {assignment.total_score != null ? ` · ${assignment.total_score} marks` : ""}
                  </span>
                </button>
                {expandedId === assignment.id && (
                  <div className="space-y-4 border-t border-gray-100 p-4 dark:border-gray-700">
                    <p className="whitespace-pre-wrap text-sm text-gray-700 dark:text-gray-300">{assignment.instructions}</p>
                    {!assignment.submissions.length ? (
                      <p className="text-sm text-gray-500">No learner submissions yet.</p>
                    ) : (
                      <div className="space-y-3">
                        {assignment.submissions.map((submission) => (
                          <div key={submission.id} className="grid gap-3 rounded-lg border border-gray-200 p-3 dark:border-gray-700 md:grid-cols-[1fr_auto_auto_auto] md:items-center">
                            <div>
                              <p className="font-medium text-gray-900 dark:text-white">{submission.user_name || "Learner"}</p>
                              <p className="text-xs text-gray-500">
                                {submission.created_at ? new Date(submission.created_at).toLocaleString() : "Submission"}
                                {submission.score != null ? ` · Score ${submission.score}` : " · Awaiting marks"}
                              </p>
                            </div>
                            <button
                              type="button"
                              onClick={() => void openSubmission(submission.id)}
                              disabled={openingId === submission.id}
                              className="inline-flex items-center justify-center gap-2 rounded-lg border px-3 py-2 text-sm disabled:opacity-50"
                            >
                              <Download className="h-4 w-4" />
                              {openingId === submission.id ? "Opening..." : "Open file"}
                            </button>
                            <input
                              type="number"
                              min="0"
                              max={assignment.total_score ?? undefined}
                              step="1"
                              aria-label={`Score for ${submission.user_name || "learner"}`}
                              placeholder="Score (blank keeps current)"
                              value={scores[submission.id] ?? (submission.score == null ? "" : String(submission.score))}
                              onChange={(event) =>
                                setScores((current) => ({ ...current, [submission.id]: event.target.value }))
                              }
                              className="w-full rounded-lg border border-gray-300 bg-white px-3 py-2 text-sm dark:border-gray-600 dark:bg-gray-900 dark:text-white"
                            />
                            <div className="flex gap-2">
                              <input
                                type="number"
                                min="0"
                                step="1"
                                aria-label={`XP reward for ${submission.user_name || "learner"}`}
                                placeholder="XP (blank keeps current)"
                                value={xpValues[submission.id] ?? String(submission.xp_value ?? 0)}
                                onChange={(event) =>
                                  setXpValues((current) => ({ ...current, [submission.id]: event.target.value }))
                                }
                                className="w-24 rounded-lg border border-gray-300 bg-white px-3 py-2 text-sm dark:border-gray-600 dark:bg-gray-900 dark:text-white"
                              />
                              <button
                                type="button"
                                onClick={() => void gradeSubmission(assignment, submission)}
                                disabled={gradingId === submission.id}
                                className="rounded-lg bg-blue-600 px-3 py-2 text-sm font-medium text-white disabled:opacity-50"
                              >
                                {gradingId === submission.id ? "Saving..." : "Save"}
                              </button>
                            </div>
                          </div>
                        ))}
                      </div>
                    )}
                  </div>
                )}
              </article>
            ))}
          </div>
        )}
      </section>
    </div>
  );
}
