import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import { CourseBuilder } from "../../../tutor/src/components/course-builder";
import { TutorPageSkeleton } from "../../../tutor/src/components/tutor-page-skeleton";
import {
  adminCourseBuilderApi,
  getCourseReviewHistory,
  recordCourseReview,
} from "@/lib/admin-learning";
import type { CourseReviewRecord } from "../../../tutor/src/lib/api";

const reviewCriteria = [
  ["learning_outcomes", "Learning outcomes are clear and measurable."],
  ["curriculum_quality", "The curriculum is complete and logically ordered."],
  ["assessment_alignment", "Assessments align with the stated outcomes."],
  ["accessibility", "Course materials and instructions are accessible."],
  ["pricing_and_metadata", "Pricing, language, and course details are accurate."],
] as const;

type ReviewCriterion = (typeof reviewCriteria)[number][0];
type ReviewRubric = Record<ReviewCriterion, boolean>;

const emptyRubric = (): ReviewRubric => ({
  learning_outcomes: false,
  curriculum_quality: false,
  assessment_alignment: false,
  accessibility: false,
  pricing_and_metadata: false,
});

function CourseReviewPanel({ courseId, onComplete }: { courseId: string; onComplete: () => void }) {
  const [status, setStatus] = useState<string | null>(null);
  const [history, setHistory] = useState<CourseReviewRecord[]>([]);
  const [rubric, setRubric] = useState<ReviewRubric>(emptyRubric);
  const [feedback, setFeedback] = useState("");
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let active = true;
    setLoading(true);
    setError(null);
    Promise.all([adminCourseBuilderApi.getCourse(courseId), getCourseReviewHistory(courseId)])
      .then(([course, records]) => {
        if (!active) return;
        const record = course?.course ?? course;
        setStatus(typeof record?.status === "string" ? record.status : null);
        setHistory(records);
      })
      .catch((cause: unknown) => {
        if (active) {
          setError(cause instanceof Error ? cause.message : "Could not load course review data.");
        }
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [courseId]);

  async function submitDecision(action: "approve" | "request_changes") {
    setSaving(true);
    setError(null);
    try {
      await recordCourseReview(
        courseId,
        action,
        action === "approve" ? rubric : {},
        feedback.trim(),
      );
      onComplete();
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : "Could not save the review decision.");
    } finally {
      setSaving(false);
    }
  }

  const allCriteriaComplete = Object.values(rubric).every(Boolean);

  return (
    <section
      className="space-y-5 rounded-xl border border-border bg-card p-4 sm:p-6"
      aria-labelledby="course-review-title"
    >
      <div>
        <h2 id="course-review-title" className="text-lg font-semibold text-foreground">
          Course review
        </h2>
        <p className="mt-1 text-sm text-muted-foreground">
          Check each quality criterion before approval. Request changes with actionable feedback.
        </p>
      </div>
      {loading ? (
        <p role="status" className="text-sm text-muted-foreground">
          Loading review history...
        </p>
      ) : (
        <>
          {status === "Pending Approval" ? (
            <>
              <fieldset className="space-y-3">
                <legend className="mb-2 text-sm font-semibold text-foreground">
                  Review rubric
                </legend>
                {reviewCriteria.map(([key, label]) => (
                  <label key={key} className="flex items-start gap-3 text-sm text-foreground">
                    <input
                      type="checkbox"
                      checked={rubric[key]}
                      disabled={saving}
                      onChange={(event) =>
                        setRubric((current) => ({ ...current, [key]: event.target.checked }))
                      }
                      className="mt-0.5 h-4 w-4 accent-primary"
                    />
                    <span>{label}</span>
                  </label>
                ))}
              </fieldset>
              <label className="block space-y-2 text-sm font-medium text-foreground">
                Reviewer feedback
                <textarea
                  value={feedback}
                  onChange={(event) => setFeedback(event.target.value)}
                  disabled={saving}
                  maxLength={3000}
                  rows={4}
                  className="w-full rounded-lg border border-border bg-background px-3 py-2 font-normal"
                  placeholder="Explain what should be improved if requesting changes."
                />
              </label>
              <div className="flex flex-col gap-3 sm:flex-row">
                <button
                  type="button"
                  onClick={() => void submitDecision("approve")}
                  disabled={saving || !allCriteriaComplete}
                  className="rounded-lg bg-primary px-4 py-2.5 text-sm font-semibold text-primary-foreground disabled:cursor-not-allowed disabled:opacity-50"
                >
                  {saving ? "Saving..." : "Approve and publish"}
                </button>
                <button
                  type="button"
                  onClick={() => void submitDecision("request_changes")}
                  disabled={saving || !feedback.trim()}
                  className="rounded-lg border border-border px-4 py-2.5 text-sm font-semibold text-foreground disabled:cursor-not-allowed disabled:opacity-50"
                >
                  Request changes
                </button>
              </div>
            </>
          ) : (
            <p className="rounded-lg bg-muted p-3 text-sm text-muted-foreground">
              This course is not currently awaiting review. Existing review history is shown below.
            </p>
          )}
          {error && (
            <p role="alert" className="text-sm text-destructive">
              {error}
            </p>
          )}
          <div className="border-t border-border pt-4">
            <h3 className="text-sm font-semibold text-foreground">Review history</h3>
            {history.length ? (
              <ol className="mt-3 space-y-4">
                {history.map((review) => (
                  <li key={review.id} className="border-l-2 border-border pl-3">
                    <p className="text-sm font-medium text-foreground">
                      {review.action === "submitted"
                        ? "Submitted for review"
                        : review.action === "approved"
                          ? "Approved"
                          : "Changes requested"}
                      <time className="ml-2 font-normal text-muted-foreground">
                        {new Date(review.created_at).toLocaleString()}
                      </time>
                    </p>
                    {review.feedback && (
                      <p className="mt-1 whitespace-pre-wrap text-sm text-muted-foreground">
                        {review.feedback}
                      </p>
                    )}
                  </li>
                ))}
              </ol>
            ) : (
              <p className="mt-2 text-sm text-muted-foreground">No review history yet.</p>
            )}
          </div>
        </>
      )}
    </section>
  );
}

export const Route = createFileRoute("/admin/course-builder")({
  validateSearch: (search: Record<string, unknown>) => ({
    courseId: typeof search.courseId === "string" ? search.courseId : undefined,
  }),
  component: AdminCourseBuilder,
  pendingComponent: () => <TutorPageSkeleton variant="builder" />,
});

function AdminCourseBuilder() {
  const { courseId } = Route.useSearch();
  const navigate = useNavigate();
  return (
    <div className="mx-auto w-full max-w-[1200px] space-y-4 px-1 pb-24 sm:px-2 lg:pb-8">
      <Link to="/admin/courses" className="text-sm font-semibold text-primary hover:underline">
        Back to Courses
      </Link>
      {courseId && (
        <CourseReviewPanel
          courseId={courseId}
          onComplete={() => void navigate({ to: "/admin/courses" })}
        />
      )}
      <CourseBuilder
        courseId={courseId}
        api={adminCourseBuilderApi}
        isAdmin
        onComplete={() => void navigate({ to: "/admin/courses" })}
      />
    </div>
  );
}
