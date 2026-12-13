import { createFileRoute } from "@tanstack/react-router";
import { useCallback, useEffect, useMemo, useState, type FormEvent } from "react";
import { BookOpen, Download, FileText, Plus, RefreshCw, Search } from "lucide-react";
import { Skeleton } from "@/components/ui/skeleton";
import {
  createModuleAssignment,
  getAssignmentSubmissionDownloadUrl,
  getAssignmentSubmissions,
  getCourseModules,
  getModuleAssignments,
  getTutorCourses,
  reviewAssignmentSubmission,
  type ApiCourse,
} from "@/lib/api";

export const Route = createFileRoute("/tutor/assignments")({ component: TutorAssignments });

type Submission = {
  id: string;
  user_id: string;
  user_name?: string;
  upload_url: string;
  score: number | null;
  xp_value: number;
  created_at?: string;
};

type ManagedAssignment = {
  id: string;
  title: string;
  instructions: string;
  courseId: string;
  courseTitle: string;
  moduleTitle: string;
  totalScore: number | null;
  submissions: Submission[];
};

type TutorModule = { id: string; title: string };
type ModuleRecord = { id?: string; title?: string };
type AssignmentRecord = {
  id?: string;
  title?: string;
  questions?: string;
  total_score?: number | null;
};

function AssignmentsSkeleton() {
  return (
    <div
      className="mx-auto max-w-7xl space-y-6 p-4 sm:p-6"
      aria-busy="true"
      aria-label="Loading tutor assignments"
    >
      <header className="flex items-center justify-between gap-4 rounded-xl border border-border bg-card p-5">
        <div className="space-y-2">
          <Skeleton className="h-7 w-44" />
          <Skeleton className="h-4 w-72 max-w-full" />
        </div>
        <div className="flex gap-2">
          <Skeleton className="h-10 w-24 rounded-lg" />
          <Skeleton className="h-10 w-40 rounded-lg" />
        </div>
      </header>
      <div className="grid gap-3 sm:grid-cols-3">
        {[0, 1, 2].map((item) => (
          <div key={item} className="space-y-3 rounded-xl border border-border bg-card p-4">
            <Skeleton className="h-7 w-16" />
            <Skeleton className="h-4 w-28" />
          </div>
        ))}
      </div>
      <Skeleton className="h-10 w-full max-w-md rounded-lg" />
      <div className="space-y-3">
        {[0, 1, 2, 3].map((item) => (
          <div key={item} className="flex items-center justify-between rounded-xl border border-border bg-card p-5">
            <div className="space-y-2">
              <Skeleton className="h-5 w-56 max-w-full" />
              <Skeleton className="h-4 w-40" />
            </div>
            <Skeleton className="h-4 w-28" />
          </div>
        ))}
      </div>
    </div>
  );
}

function TutorAssignments() {
  const [assignments, setAssignments] = useState<ManagedAssignment[]>([]);
  const [courses, setCourses] = useState<ApiCourse[]>([]);
  const [modulesByCourse, setModulesByCourse] = useState<Record<string, TutorModule[]>>({});
  const [query, setQuery] = useState("");
  const [expandedId, setExpandedId] = useState<string | null>(null);
  const [showCreateForm, setShowCreateForm] = useState(false);
  const [courseId, setCourseId] = useState("");
  const [moduleId, setModuleId] = useState("");
  const [title, setTitle] = useState("");
  const [instructions, setInstructions] = useState("");
  const [totalScore, setTotalScore] = useState("");
  const [scores, setScores] = useState<Record<string, string>>({});
  const [xpValues, setXpValues] = useState<Record<string, string>>({});
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [gradingId, setGradingId] = useState<string | null>(null);
  const [openingId, setOpeningId] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  const loadAssignments = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const courseList = await getTutorCourses();
      const courseModules = await Promise.all(
        courseList.map(async (course) => ({
          course,
          modules: (await getCourseModules(course.id)).map((module: ModuleRecord) => ({
            id: String(module.id),
            title: String(module.title ?? "Module"),
          })),
        })),
      );
      setCourses(courseList);
      setModulesByCourse(
        Object.fromEntries(courseModules.map(({ course, modules }) => [course.id, modules])),
      );
      const groups = await Promise.all(
        courseModules.flatMap(({ course, modules }) =>
          modules.map(async (module) => ({
            course,
            module,
            assignments: await getModuleAssignments(module.id),
          })),
        ),
      );
      const hydrated = await Promise.all(
        groups.flatMap(({ course, module, assignments: moduleAssignments }) =>
          moduleAssignments.map(async (assignment: AssignmentRecord) => {
            const id = String(assignment.id ?? "");
            const submissions = (await getAssignmentSubmissions(id)) as Submission[];
            return {
              id,
              title: String(assignment.title ?? "Assignment"),
              instructions: String(assignment.questions ?? ""),
              courseId: course.id,
              courseTitle: course.title,
              moduleTitle: module.title,
              totalScore:
                assignment.total_score == null ? null : Number(assignment.total_score),
              submissions,
            } satisfies ManagedAssignment;
          }),
        ),
      );
      setAssignments(hydrated);
      setCourseId((current) => current || courseList[0]?.id || "");
      const firstModule = courseModules[0]?.modules[0];
      setModuleId((current) => current || firstModule?.id || "");
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : "Could not load assignments.");
      setAssignments([]);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void loadAssignments();
  }, [loadAssignments]);

  const selectedModules = modulesByCourse[courseId] ?? [];
  const filtered = useMemo(() => {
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

  async function handleCreate(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!courseId || !moduleId) {
      setError("Choose a course and module before creating an assignment.");
      return;
    }
    if (!totalScore.trim() || !Number.isInteger(Number(totalScore)) || Number(totalScore) < 1) {
      setError("Enter a positive whole-number maximum score so the 50% pass threshold can be graded.");
      return;
    }
    setSaving(true);
    setError(null);
    try {
      await createModuleAssignment(moduleId, {
        title: title.trim(),
        questions: instructions.trim(),
        total_score: totalScore ? Number(totalScore) : null,
      });
      setTitle("");
      setInstructions("");
      setTotalScore("");
      setShowCreateForm(false);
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
      const url = await getAssignmentSubmissionDownloadUrl(submissionId);
      if (popup) popup.location.href = url;
      else setError("Allow pop-ups to open the submitted file.");
    } catch (cause) {
      popup?.close();
      setError(cause instanceof Error ? cause.message : "Could not open the submitted file.");
    } finally {
      setOpeningId(null);
    }
  }

  async function gradeSubmission(assignment: ManagedAssignment, submission: Submission) {
    const scoreText = scores[submission.id] ?? (submission.score == null ? "" : String(submission.score));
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
    if (score !== undefined && assignment.totalScore != null && score > assignment.totalScore) {
      setError(`Score cannot exceed ${assignment.totalScore}.`);
      return;
    }
    if (xpValue !== undefined && (!Number.isInteger(xpValue) || xpValue < 0)) {
      setError("XP reward must be a non-negative whole number.");
      return;
    }
    setGradingId(submission.id);
    setError(null);
    try {
      const response = await reviewAssignmentSubmission(submission.id, {
        score,
        xp_value: xpValue,
      });
      const reviewed = response?.submission ?? response;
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
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : "Could not save this grade.");
    } finally {
      setGradingId(null);
    }
  }

  if (loading) return <AssignmentsSkeleton />;

  return (
    <div className="mx-auto max-w-7xl space-y-6 p-4 sm:p-6">
      <header className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
        <div>
          <h2 className="text-2xl font-bold text-gray-900 sm:text-3xl">Assignments</h2>
          <p className="mt-1 text-sm text-gray-500">
            Add assignments to any course module and review learner uploads.
          </p>
        </div>
        <div className="flex gap-2">
          <button
            type="button"
            onClick={() => void loadAssignments()}
            className="inline-flex items-center gap-2 rounded-lg border border-gray-200 px-3 py-2 text-sm font-medium text-gray-700 hover:bg-gray-50"
          >
            <RefreshCw className="h-4 w-4" /> Refresh
          </button>
          <button
            type="button"
            onClick={() => setShowCreateForm((open) => !open)}
            className="inline-flex items-center gap-2 rounded-lg bg-primary px-3 py-2 text-sm font-semibold text-primary-foreground hover:bg-primary/90"
          >
            <Plus className="h-4 w-4" /> Create assignment
          </button>
        </div>
      </header>

      <div className="grid gap-3 sm:grid-cols-3">
        <div className="rounded-xl border border-gray-200 bg-white p-4">
          <p className="text-2xl font-bold text-gray-900">{assignments.length}</p>
          <p className="text-sm text-gray-500">Assignments</p>
        </div>
        <div className="rounded-xl border border-gray-200 bg-white p-4">
          <p className="text-2xl font-bold text-blue-600">{submissionCount}</p>
          <p className="text-sm text-gray-500">Learner uploads</p>
        </div>
        <div className="rounded-xl border border-gray-200 bg-white p-4">
          <p className="text-2xl font-bold text-amber-600">{pendingCount}</p>
          <p className="text-sm text-gray-500">Awaiting marks</p>
        </div>
      </div>

      {showCreateForm && (
        <form onSubmit={(event) => void handleCreate(event)} className="space-y-4 rounded-xl border border-gray-200 bg-white p-5">
          <h3 className="text-lg font-semibold text-gray-900">New assignment</h3>
          <div className="grid gap-4 sm:grid-cols-3">
            <label className="text-sm font-medium text-gray-700">
              Course
              <select
                value={courseId}
                onChange={(event) => {
                  const nextCourseId = event.currentTarget.value;
                  setCourseId(nextCourseId);
                  setModuleId(modulesByCourse[nextCourseId]?.[0]?.id ?? "");
                }}
                required
                className="mt-1 w-full rounded-lg border border-gray-300 bg-white px-3 py-2"
              >
                {courses.map((course) => (
                  <option key={course.id} value={course.id}>{course.title}</option>
                ))}
              </select>
            </label>
            <label className="text-sm font-medium text-gray-700">
              Course module
              <select
                value={moduleId}
                onChange={(event) => setModuleId(event.currentTarget.value)}
                required
                disabled={!selectedModules.length}
                className="mt-1 w-full rounded-lg border border-gray-300 bg-white px-3 py-2 disabled:bg-gray-100"
              >
                {selectedModules.map((module) => (
                  <option key={module.id} value={module.id}>{module.title}</option>
                ))}
              </select>
            </label>
            <label className="text-sm font-medium text-gray-700">
              Maximum marks
              <input
                type="number"
                min="1"
                step="1"
                value={totalScore}
                onChange={(event) => setTotalScore(event.currentTarget.value)}
                required
                className="mt-1 w-full rounded-lg border border-gray-300 px-3 py-2"
              />
              <span className="mt-1 block text-xs text-gray-500">A score of 50% or higher is required to pass.</span>
            </label>
          </div>
          <label className="block text-sm font-medium text-gray-700">
            Assignment title
            <input
              value={title}
              onChange={(event) => setTitle(event.currentTarget.value)}
              required
              maxLength={200}
              className="mt-1 w-full rounded-lg border border-gray-300 px-3 py-2"
            />
          </label>
          <label className="block text-sm font-medium text-gray-700">
            Instructions
            <textarea
              value={instructions}
              onChange={(event) => setInstructions(event.currentTarget.value)}
              required
              rows={4}
              className="mt-1 w-full rounded-lg border border-gray-300 px-3 py-2"
            />
          </label>
          <div className="flex justify-end gap-2">
            <button type="button" onClick={() => setShowCreateForm(false)} className="rounded-lg border px-4 py-2 text-sm">
              Cancel
            </button>
            <button
              type="submit"
              disabled={saving || !courses.length || !selectedModules.length}
              className="rounded-lg bg-primary px-4 py-2 text-sm font-semibold text-primary-foreground disabled:opacity-60"
            >
              {saving ? "Creating..." : "Create assignment"}
            </button>
          </div>
        </form>
      )}

      <div className="relative rounded-xl border border-gray-200 bg-white p-3">
        <Search className="absolute left-6 top-1/2 h-4 w-4 -translate-y-1/2 text-gray-400" />
        <input
          value={query}
          onChange={(event) => setQuery(event.target.value)}
          placeholder="Search assignments or courses..."
          className="w-full rounded-lg bg-gray-50 py-2.5 pl-10 pr-4 text-sm outline-none focus:ring-2 focus:ring-blue-200"
        />
      </div>
      {error && (
        <div role="alert" className="rounded-xl border border-red-200 bg-red-50 p-4 text-sm text-red-700">
          {error}
        </div>
      )}
      {filtered.length === 0 ? (
        <div className="rounded-xl border border-gray-200 bg-white p-12 text-center">
          <FileText className="mx-auto mb-3 h-12 w-12 text-gray-300" />
          <p className="font-medium text-gray-700">No assignments yet</p>
          <p className="mt-1 text-sm text-gray-400">Create one and choose where it belongs in a course.</p>
        </div>
      ) : (
        <div className="space-y-4">
          {filtered.map((assignment) => {
            const expanded = expandedId === assignment.id;
            return (
              <article key={assignment.id} className="overflow-hidden rounded-xl border border-gray-200 bg-white">
                <div className="flex flex-wrap items-start justify-between gap-4 p-5">
                  <div className="min-w-0">
                    <h3 className="font-semibold text-gray-900">{assignment.title}</h3>
                    <p className="mt-1 flex items-center gap-1 text-sm text-gray-500">
                      <BookOpen className="h-3.5 w-3.5" />
                      {assignment.courseTitle} · {assignment.moduleTitle}
                    </p>
                    <p className="mt-3 whitespace-pre-wrap text-sm text-gray-600">{assignment.instructions}</p>
                    <p className="mt-2 text-xs text-gray-500">
                      {assignment.totalScore == null ? "Marks not capped" : `${assignment.totalScore} marks`} · {assignment.submissions.length} submissions
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() => setExpandedId(expanded ? null : assignment.id)}
                    className="rounded-lg border border-gray-200 px-3 py-2 text-sm font-medium text-gray-700 hover:bg-gray-50"
                  >
                    {expanded ? "Hide submissions" : "Review submissions"}
                  </button>
                </div>
                {expanded && (
                  <div className="space-y-3 border-t border-gray-100 bg-gray-50 p-4">
                    {assignment.submissions.length === 0 ? (
                      <p className="py-4 text-center text-sm text-gray-500">No learner submissions yet.</p>
                    ) : assignment.submissions.map((submission) => (
                      <div key={submission.id} className="grid gap-3 rounded-lg border border-gray-200 bg-white p-4 sm:grid-cols-[1fr_auto]">
                        <div>
                          <p className="font-medium text-gray-900">{submission.user_name ?? "Learner"}</p>
                          <p className="mt-1 text-xs text-gray-500">
                            Submitted {submission.created_at ? new Date(submission.created_at).toLocaleString() : ""}
                            {submission.score == null ? " · Awaiting marks" : ` · Marked ${submission.score}${assignment.totalScore == null ? "" : ` / ${assignment.totalScore}`}`}
                          </p>
                          <div className="mt-3 flex flex-wrap items-end gap-2">
                            <label className="text-xs font-medium text-gray-600">
                              Score <span className="font-normal">(blank keeps current)</span>
                              <input
                                type="number"
                                min="0"
                                max={assignment.totalScore ?? undefined}
                                step="1"
                                value={scores[submission.id] ?? (submission.score == null ? "" : String(submission.score))}
                                onChange={(event) => setScores((current) => ({ ...current, [submission.id]: event.currentTarget.value }))}
                                className="mt-1 block w-28 rounded-md border border-gray-300 px-2 py-1.5 text-sm"
                              />
                            </label>
                            <label className="text-xs font-medium text-gray-600">
                              XP reward <span className="font-normal">(blank keeps current)</span>
                              <input
                                type="number"
                                min="0"
                                step="1"
                                value={xpValues[submission.id] ?? String(submission.xp_value ?? 0)}
                                onChange={(event) => setXpValues((current) => ({ ...current, [submission.id]: event.currentTarget.value }))}
                                className="mt-1 block w-28 rounded-md border border-gray-300 px-2 py-1.5 text-sm"
                              />
                            </label>
                            <button
                              type="button"
                              disabled={gradingId === submission.id}
                              onClick={() => void gradeSubmission(assignment, submission)}
                              className="rounded-md bg-primary px-3 py-2 text-xs font-semibold text-primary-foreground disabled:opacity-60"
                            >
                              {gradingId === submission.id ? "Saving..." : "Save marks"}
                            </button>
                          </div>
                        </div>
                        <button
                          type="button"
                          disabled={openingId === submission.id}
                          onClick={() => void openSubmission(submission.id)}
                          className="inline-flex h-fit items-center gap-2 rounded-lg border border-gray-200 px-3 py-2 text-sm font-medium text-gray-700 hover:bg-gray-50 disabled:opacity-60"
                        >
                          <Download className="h-4 w-4" />
                          {openingId === submission.id ? "Opening..." : "Open file"}
                        </button>
                      </div>
                    ))}
                  </div>
                )}
              </article>
            );
          })}
        </div>
      )}
    </div>
  );
}

export default TutorAssignments;
