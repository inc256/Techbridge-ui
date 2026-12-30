import { useEffect, useState } from "react";
import {
  adminCourseBuilderApi,
  getCourseReviewHistory,
  recordCourseReview,
} from "@/lib/admin-learning";
import { getTutorModuleResourceUrl, type CourseReviewRecord } from "../../../tutor/src/lib/api";
import { sanitizeHtml } from "../../../tutor/src/components/rich-text-editor";

type ReviewCourse = {
  title: string;
  summary: string;
  description: string;
  level: string;
  language: string;
  price: string;
  outcomes: string[];
  requirements: string[];
};

type ReviewLesson = {
  id: string;
  title: string;
  type: string;
  contentUrl: string;
  notesText: string;
};

type ReviewModule = {
  id: string;
  title: string;
  description: string;
  lessons: ReviewLesson[];
};

type ApiRecord = Record<string, unknown>;

function asRecord(value: unknown): ApiRecord {
  return typeof value === "object" && value !== null && !Array.isArray(value)
    ? (value as ApiRecord)
    : {};
}

function readText(value: unknown) {
  return typeof value === "string" ? value.trim() : "";
}

function readTextList(value: unknown) {
  return Array.isArray(value)
    ? value.filter((item): item is string => typeof item === "string" && Boolean(item.trim()))
    : [];
}

export function CourseReviewPanel({
  courseId,
  onComplete,
}: {
  courseId: string;
  onComplete: () => void;
}) {
  const [status, setStatus] = useState<string | null>(null);
  const [course, setCourse] = useState<ReviewCourse | null>(null);
  const [modules, setModules] = useState<ReviewModule[]>([]);
  const [history, setHistory] = useState<CourseReviewRecord[]>([]);
  const [feedback, setFeedback] = useState("");
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [resourceError, setResourceError] = useState<string | null>(null);
  const [resourceLoadingId, setResourceLoadingId] = useState<string | null>(null);
  const [resourceUrls, setResourceUrls] = useState<Record<string, string>>({});

  useEffect(() => {
    let active = true;
    setLoading(true);
    setError(null);
    setResourceError(null);
    setCourse(null);
    setModules([]);
    setHistory([]);
    setFeedback("");
    setResourceLoadingId(null);
    setResourceUrls({});
    Promise.all([
      adminCourseBuilderApi.getCourse(courseId),
      adminCourseBuilderApi.getCourseModules(courseId),
      getCourseReviewHistory(courseId),
    ])
      .then(([coursePayload, modulePayload, records]) => {
        if (!active) return;
        const record = asRecord(asRecord(coursePayload).course ?? coursePayload);
        const currency = readText(record.currency);
        const coursePrice = Number(record.price);
        const reviewCourse: ReviewCourse = {
          title: readText(record.title) || "Untitled course",
          summary: readText(record.summary),
          description: readText(record.description),
          level: readText(record.level),
          language: readText(record.language),
          price:
            Number.isFinite(coursePrice) && coursePrice > 0
              ? `${currency} ${coursePrice.toLocaleString()}`.trim()
              : "Free",
          outcomes: readTextList(record.outcomes),
          requirements: readTextList(record.requirements),
        };
        const reviewModules = modulePayload.map((module: unknown, moduleIndex: number) => {
          const moduleRecord = asRecord(module);
          const moduleId = readText(moduleRecord.id);
          const lessonRecords = Array.isArray(moduleRecord.lessons) ? moduleRecord.lessons : [];
          return {
            id: moduleId,
            title: readText(moduleRecord.title) || `Module ${moduleIndex + 1}`,
            description: readText(moduleRecord.description),
            lessons: lessonRecords.map((lesson, lessonIndex) => {
              const lessonRecord = asRecord(lesson);
              return {
                id: readText(lessonRecord.id) || `${moduleId}-${lessonIndex}`,
                title: readText(lessonRecord.title) || `Lesson ${lessonIndex + 1}`,
                type: readText(lessonRecord.type) || "Lesson",
                contentUrl: readText(lessonRecord.contentUrl ?? lessonRecord.content_url),
                notesText: readText(lessonRecord.notesText),
              };
            }),
          };
        });
        setCourse(reviewCourse);
        setModules(reviewModules);
        setStatus(readText(record.status) || null);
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

  async function prepareResourcePreview(moduleId: string, lesson: ReviewLesson) {
    setResourceError(null);
    setResourceLoadingId(lesson.id);
    try {
      const url = /^https?:\/\//i.test(lesson.contentUrl)
        ? lesson.contentUrl
        : await getTutorModuleResourceUrl(moduleId, lesson.contentUrl);
      setResourceUrls((current) => ({ ...current, [lesson.id]: url }));
    } catch (cause) {
      setResourceError(
        cause instanceof Error ? cause.message : "Could not prepare the lesson resource preview.",
      );
    } finally {
      setResourceLoadingId(null);
    }
  }

  async function submitDecision(action: "approve" | "request_changes") {
    setSaving(true);
    setError(null);
    try {
      await recordCourseReview(courseId, action, feedback.trim());
      onComplete();
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : "Could not save the review decision.");
    } finally {
      setSaving(false);
    }
  }

  const isPendingApproval =
    status?.toLowerCase().replace(/[_-]/g, " ").trim() === "pending approval";

  return (
    <section
      className="space-y-5 rounded-xl border border-border bg-card p-4 sm:p-6"
      aria-labelledby="course-review-title"
    >
      <div>
        <h2 id="course-review-title" className="text-lg font-semibold text-foreground">
          Review course
        </h2>
        <p className="mt-1 text-sm text-muted-foreground">
          Review the course overview and curriculum. Open any lesson to inspect its content before
          deciding.
        </p>
      </div>
      {loading ? (
        <p role="status" className="text-sm text-muted-foreground">
          Loading course content...
        </p>
      ) : (
        <>
          {course && (
            <div className="space-y-5 rounded-lg border border-border bg-background p-4">
              <div>
                <div className="flex flex-wrap items-center gap-2">
                  <h3 className="text-xl font-semibold text-foreground">{course.title}</h3>
                  {course.level && (
                    <span className="rounded-full bg-muted px-2.5 py-1 text-xs text-muted-foreground">
                      {course.level}
                    </span>
                  )}
                </div>
                <p className="mt-2 text-sm text-muted-foreground">
                  {[course.language, course.price].filter(Boolean).join(" · ")}
                </p>
              </div>
              {course.summary && (
                <p className="text-sm font-medium text-foreground">{course.summary}</p>
              )}
              {course.description && (
                <p className="whitespace-pre-wrap text-sm leading-6 text-muted-foreground">
                  {course.description}
                </p>
              )}
              {(course.outcomes.length > 0 || course.requirements.length > 0) && (
                <div className="grid gap-4 sm:grid-cols-2">
                  {course.outcomes.length > 0 && (
                    <div>
                      <h4 className="text-sm font-semibold text-foreground">Learning outcomes</h4>
                      <ul className="mt-2 list-disc space-y-1 pl-5 text-sm text-muted-foreground">
                        {course.outcomes.map((outcome, index) => (
                          <li key={`${outcome}-${index}`}>{outcome}</li>
                        ))}
                      </ul>
                    </div>
                  )}
                  {course.requirements.length > 0 && (
                    <div>
                      <h4 className="text-sm font-semibold text-foreground">Requirements</h4>
                      <ul className="mt-2 list-disc space-y-1 pl-5 text-sm text-muted-foreground">
                        {course.requirements.map((requirement, index) => (
                          <li key={`${requirement}-${index}`}>{requirement}</li>
                        ))}
                      </ul>
                    </div>
                  )}
                </div>
              )}
              <div className="border-t border-border pt-4">
                <h4 className="text-sm font-semibold text-foreground">Course content</h4>
                {modules.length ? (
                  <div className="mt-3 space-y-3">
                    {modules.map((module) => (
                      <section key={module.id} className="rounded-lg border border-border p-3">
                        <h5 className="font-medium text-foreground">{module.title}</h5>
                        {module.description && (
                          <p className="mt-1 text-sm text-muted-foreground">{module.description}</p>
                        )}
                        {module.lessons.length ? (
                          <div className="mt-3 space-y-2">
                            {module.lessons.map((lesson) => (
                              <details key={lesson.id} className="rounded-md bg-muted/50 px-3 py-2">
                                <summary className="cursor-pointer text-sm font-medium text-foreground">
                                  {lesson.title}
                                  <span className="ml-2 text-xs font-normal text-muted-foreground">
                                    {lesson.type}
                                  </span>
                                </summary>
                                <div className="pt-3">
                                  {lesson.notesText ? (
                                    <div
                                      className="prose prose-sm max-w-none text-foreground"
                                      dangerouslySetInnerHTML={{
                                        __html: sanitizeHtml(lesson.notesText),
                                      }}
                                    />
                                  ) : (
                                    <p className="text-sm text-muted-foreground">
                                      No written lesson content.
                                    </p>
                                  )}
                                  {lesson.contentUrl && (
                                    <div className="mt-3">
                                      {resourceUrls[lesson.id] ? (
                                        <a
                                          href={resourceUrls[lesson.id]}
                                          target="_blank"
                                          rel="noreferrer"
                                          className="text-sm font-semibold text-primary underline"
                                        >
                                          Open lesson resource
                                        </a>
                                      ) : (
                                        <button
                                          type="button"
                                          onClick={() =>
                                            void prepareResourcePreview(module.id, lesson)
                                          }
                                          disabled={resourceLoadingId === lesson.id}
                                          className="text-sm font-semibold text-primary underline disabled:opacity-60"
                                        >
                                          {resourceLoadingId === lesson.id
                                            ? "Preparing preview..."
                                            : "Preview lesson resource"}
                                        </button>
                                      )}
                                    </div>
                                  )}
                                </div>
                              </details>
                            ))}
                          </div>
                        ) : (
                          <p className="mt-2 text-sm text-muted-foreground">
                            No lessons in this module.
                          </p>
                        )}
                      </section>
                    ))}
                  </div>
                ) : (
                  <p className="mt-2 text-sm text-muted-foreground">
                    No course modules have been added yet.
                  </p>
                )}
                {resourceError && (
                  <p role="alert" className="mt-3 text-sm text-destructive">
                    {resourceError}
                  </p>
                )}
              </div>
            </div>
          )}
          {isPendingApproval ? (
            <>
              <label className="block space-y-2 text-sm font-medium text-foreground">
                Reviewer feedback (optional for approval)
                <textarea
                  value={feedback}
                  onChange={(event) => setFeedback(event.target.value)}
                  disabled={saving}
                  maxLength={3000}
                  rows={4}
                  className="w-full rounded-lg border border-border bg-background px-3 py-2 font-normal"
                  placeholder="Optional for approval; required when requesting changes."
                />
              </label>
              <div className="flex flex-col gap-3 sm:flex-row">
                <button
                  type="button"
                  onClick={() => void submitDecision("approve")}
                  disabled={saving}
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
