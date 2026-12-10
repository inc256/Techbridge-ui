import { useEffect, useState } from "react";
import { enrollInCourse, setWeeklyTaskProgress, type StudentEnrollment } from "@/lib/api";

type WeeklyCoursePlanProps = {
  enrollments: StudentEnrollment[];
  onRefresh: () => void;
};

function formatDate(value: string | undefined) {
  if (!value) return "Not available";
  const date = new Date(value);
  return Number.isNaN(date.getTime())
    ? "Not available"
    : new Intl.DateTimeFormat(undefined, { dateStyle: "medium" }).format(date);
}

function readCoursePlan(value: unknown): StudentEnrollment["weeklyPlan"] {
  if (!Array.isArray(value)) return [];
  return value.flatMap((entry) => {
    if (typeof entry !== "object" || entry === null) return [];
    const week = entry as Record<string, unknown>;
    if (
      typeof week.week_number !== "number" ||
      typeof week.title !== "string" ||
      typeof week.focus !== "string" ||
      !Array.isArray(week.tasks)
    ) {
      return [];
    }

    const tasks = week.tasks.flatMap((entry) => {
      if (typeof entry !== "object" || entry === null) return [];
      const task = entry as Record<string, unknown>;
      if (typeof task.id !== "string" || typeof task.title !== "string") return [];
      return [
        {
          id: task.id,
          title: task.title,
          ...(typeof task.module_id === "string" ? { module_id: task.module_id } : {}),
          ...(typeof task.lesson_id === "string" ? { lesson_id: task.lesson_id } : {}),
        },
      ];
    });

    return [{ week_number: week.week_number, title: week.title, focus: week.focus, tasks }];
  });
}

export function WeeklyCoursePlan({ enrollments, onRefresh }: WeeklyCoursePlanProps) {
  const [completedTasks, setCompletedTasks] = useState<Record<string, Set<string>>>({});
  const [busyTask, setBusyTask] = useState<string | null>(null);
  const [retaking, setRetaking] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    setCompletedTasks(
      Object.fromEntries(
        enrollments.map((enrollment) => [enrollment.id, new Set(enrollment.completedTaskIds)]),
      ),
    );
  }, [enrollments]);

  async function toggleTask(enrollment: StudentEnrollment, taskId: string) {
    const key = `${enrollment.id}:${taskId}`;
    const wasCompleted = completedTasks[enrollment.id]?.has(taskId) ?? false;
    setBusyTask(key);
    setError(null);
    try {
      await setWeeklyTaskProgress(enrollment.id, taskId, !wasCompleted);
      setCompletedTasks((current) => {
        const next = new Set(current[enrollment.id] ?? []);
        if (wasCompleted) next.delete(taskId);
        else next.add(taskId);
        return { ...current, [enrollment.id]: next };
      });
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : "Could not update this weekly task.");
    } finally {
      setBusyTask(null);
    }
  }

  async function retake(enrollment: StudentEnrollment) {
    if (!enrollment.course) return;
    setRetaking(enrollment.id);
    setError(null);
    try {
      await enrollInCourse(enrollment.course.id);
      onRefresh();
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : "Could not start a new course attempt.");
    } finally {
      setRetaking(null);
    }
  }

  function renderWeek(
    enrollment: StudentEnrollment,
    week: StudentEnrollment["weeklyPlan"][number],
    label: string,
    locked = false,
  ) {
    const current = label === "Current plan";
    return (
      <section
        key={`${enrollment.id}-${week.week_number}`}
        className={`h-full rounded-lg p-3 ${
          current ? "border border-primary/30 bg-primary/5" : "bg-secondary/40"
        }`}
      >
        <div className="flex flex-wrap items-center justify-between gap-2">
          <span className="text-[10px] font-semibold uppercase tracking-wide text-muted-foreground">
            {label}
          </span>
          {locked ? (
            <span className="rounded-full bg-secondary px-2 py-0.5 text-[10px] font-medium text-muted-foreground">
              Locked
            </span>
          ) : current ? (
            <span className="rounded-full bg-primary/10 px-2 py-0.5 text-[10px] font-medium text-primary">
              Current
            </span>
          ) : null}
        </div>
        <h4 className="mt-1 text-xs font-semibold sm:text-sm">
          Week {week.week_number}: {week.title}
        </h4>
        <p className="mt-1 text-xs text-muted-foreground">{week.focus}</p>
        {locked && (
          <p className="mt-2 text-[11px] text-muted-foreground">
            Tasks unlock when this plan becomes available.
          </p>
        )}
        {week.tasks.length > 0 && (
          <p className="mt-2 text-[11px] text-muted-foreground">
            {week.tasks.filter((task) => completedTasks[enrollment.id]?.has(task.id)).length}/
            {week.tasks.length} tasks complete
          </p>
        )}
        {week.tasks.some((task) => task.module_id || task.lesson_id) && !locked && (
          <p className="mt-1 text-[11px] text-muted-foreground">
            Curriculum-linked tasks are checked automatically when completed.
          </p>
        )}
        <ul className="mt-2 grid gap-x-4 gap-y-1.5">
          {week.tasks.map((task) => {
            const checked = completedTasks[enrollment.id]?.has(task.id) ?? false;
            const key = `${enrollment.id}:${task.id}`;
            const autoCompleted = Boolean(task.module_id || task.lesson_id);
            return (
              <li key={task.id}>
                <label className="flex items-start gap-2 text-xs">
                  <input
                    type="checkbox"
                    checked={checked}
                    disabled={
                      locked ||
                      enrollment.status.toLowerCase() === "expired" ||
                      busyTask === key ||
                      autoCompleted
                    }
                    onChange={() => void toggleTask(enrollment, task.id)}
                    className="mt-0.5 h-3.5 w-3.5 accent-primary"
                  />
                  <span className={checked ? "text-muted-foreground line-through" : ""}>
                    {task.title}
                    {autoCompleted && (
                      <span className="ml-1 text-[10px] text-muted-foreground">(automatic)</span>
                    )}
                  </span>
                </label>
              </li>
            );
          })}
        </ul>
      </section>
    );
  }

  function renderEmptyPlan(label: string, message: string, current = false) {
    return (
      <section
        key={label}
        className={`h-full rounded-lg border p-3 ${
          current ? "border-primary/30 bg-primary/5" : "border-border bg-secondary/20"
        }`}
      >
        <span className="text-[10px] font-semibold uppercase tracking-wide text-muted-foreground">
          {label}
        </span>
        <p className="mt-2 text-xs text-muted-foreground">{message}</p>
      </section>
    );
  }

  function getNextPlanMessage(status: string, totalWeeks: number, currentWeekNumber: number) {
    if (status === "completed") return "This course attempt is complete.";
    if (status === "expired") return "This course attempt has ended.";
    if (totalWeeks > 0 && currentWeekNumber >= totalWeeks) {
      return "You are on the final plan for this course.";
    }
    return "No next plan is available yet.";
  }

  return (
    <section
      className="mt-8 rounded-xl border border-border bg-card p-3 sm:p-4"
      aria-labelledby="learning-plan-heading"
    >
      <div className="mb-3 flex flex-wrap items-baseline gap-x-4 gap-y-1">
        <h2 id="learning-plan-heading" className="text-base font-semibold">
          Learning Plan
        </h2>
        <p className="text-xs text-muted-foreground">
          Review the previous, current, and next plan for each course.
        </p>
      </div>
      {error && (
        <p
          role="alert"
          className="mb-4 rounded-lg bg-destructive/5 px-3 py-2 text-sm text-destructive"
        >
          {error}
        </p>
      )}
      {enrollments.length === 0 ? (
        <p className="rounded-lg border border-dashed border-border px-4 py-4 text-center text-sm text-muted-foreground">
          Enroll in a course to see its learning plan here.
        </p>
      ) : (
        <div className="space-y-3">
          {enrollments.map((enrollment) => {
            const status = enrollment.status.toLowerCase();
            const expired = status === "expired";
            const extension = status === "extension";
            const expiryDate = enrollment.expiresAt ? new Date(enrollment.expiresAt) : null;
            const extensionDaysRemaining =
              expiryDate && !Number.isNaN(expiryDate.getTime())
                ? Math.max(0, Math.ceil((expiryDate.getTime() - Date.now()) / 86400000))
                : null;
            const originalDeadline = enrollment.originalDeadlineAt
              ? new Date(enrollment.originalDeadlineAt)
              : null;
            const courseDaysRemaining =
              originalDeadline && !Number.isNaN(originalDeadline.getTime())
                ? Math.max(0, Math.ceil((originalDeadline.getTime() - Date.now()) / 86400000))
                : null;
            const coursePlan = readCoursePlan(enrollment.course?.raw?.weekly_plan);
            const fullPlan = coursePlan.length > 0 ? coursePlan : enrollment.weeklyPlan;
            const currentWeek = enrollment.weeklyPlan.at(-1);
            const currentWeekNumber = currentWeek?.week_number ?? 0;
            const previousWeek = fullPlan.find(
              (week) => week.week_number === currentWeekNumber - 1,
            );
            const nextWeek =
              currentWeek && status !== "completed" && !expired
                ? fullPlan.find((week) => week.week_number === currentWeekNumber + 1)
                : undefined;
            const totalWeeks = Math.max(
              enrollment.weeklyPlanTotalWeeks ?? 0,
              enrollment.weeklyPlan.length,
              fullPlan.length,
            );

            return (
              <article key={enrollment.id} className="rounded-lg border border-border p-3 sm:p-4">
                <div className="grid gap-3 md:grid-cols-[minmax(13rem,0.7fr)_minmax(0,1.3fr)] md:gap-4">
                  <div className="min-w-0">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <h3 className="text-sm font-semibold">
                        {enrollment.course?.title ?? "Course"}
                      </h3>
                      <span
                        className={`rounded-full px-2 py-0.5 text-[10px] font-medium ${
                          expired
                            ? "bg-destructive/10 text-destructive"
                            : extension
                              ? "bg-amber-100 text-amber-800 dark:bg-amber-950/40 dark:text-amber-200"
                              : status === "completed"
                                ? "bg-emerald-100 text-emerald-800 dark:bg-emerald-950/40 dark:text-emerald-200"
                                : "bg-secondary text-secondary-foreground"
                        }`}
                      >
                        {enrollment.status}
                      </span>
                    </div>
                    <p className="mt-1 text-[11px] text-muted-foreground">
                      Attempt {enrollment.attemptNumber ?? 1}
                      {enrollment.originalDeadlineAt && (
                        <> · Due {formatDate(enrollment.originalDeadlineAt)}</>
                      )}
                    </p>
                    <p className="mt-1.5 text-xs text-muted-foreground">
                      {expired
                        ? "This attempt has ended. Start over to regain access."
                        : extension
                          ? `${extensionDaysRemaining ?? 0} extension days remain.`
                          : status === "completed"
                            ? `Completed on ${formatDate(enrollment.completedAt ?? undefined)}.`
                            : `${courseDaysRemaining ?? 0} days remain in your initial course period.`}
                    </p>
                    {expired && enrollment.course && (
                      <button
                        type="button"
                        onClick={() => void retake(enrollment)}
                        disabled={retaking === enrollment.id}
                        className="mt-2 rounded-lg bg-primary px-3 py-1.5 text-xs font-medium text-primary-foreground disabled:opacity-50"
                      >
                        {retaking === enrollment.id ? "Starting…" : "Start course again"}
                      </button>
                    )}
                  </div>
                  <div className="min-w-0 border-t border-border pt-3 md:border-l md:border-t-0 md:pl-4 md:pt-0">
                    {totalWeeks === 0 ? (
                      <p className="rounded-lg bg-secondary/40 p-2.5 text-xs text-muted-foreground">
                        The tutor has not added a learning plan for this course yet.
                      </p>
                    ) : (
                      <div className="space-y-2">
                        <p className="text-[11px] font-medium text-muted-foreground">
                          {currentWeek
                            ? `Week ${currentWeek.week_number} of ${totalWeeks}`
                            : "Your first plan will appear when it is available."}
                        </p>
                        <div className="grid gap-2 sm:grid-cols-2 xl:grid-cols-3">
                          {previousWeek
                            ? renderWeek(enrollment, previousWeek, "Previous plan")
                            : renderEmptyPlan("Previous plan", "No previous plan yet.")}
                          {currentWeek
                            ? renderWeek(enrollment, currentWeek, "Current plan")
                            : renderEmptyPlan(
                                "Current plan",
                                "Your current plan is not available yet.",
                                true,
                              )}
                          {nextWeek
                            ? renderWeek(enrollment, nextWeek, "Next plan", true)
                            : renderEmptyPlan(
                                "Next plan",
                                getNextPlanMessage(status, totalWeeks, currentWeekNumber),
                              )}
                        </div>
                      </div>
                    )}
                  </div>
                </div>
              </article>
            );
          })}
        </div>
      )}
    </section>
  );
}
