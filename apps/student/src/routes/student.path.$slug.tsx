import { createFileRoute, Link } from "@tanstack/react-router";
import { ArrowLeft, BookOpen, Clock3 } from "lucide-react";
import { StudentPageSkeleton } from "@/components/student-page-skeleton";
import { getLearningPath, type LearningPath } from "@/lib/api";

export const Route = createFileRoute("/student/path/$slug")({
  loader: async ({ params }): Promise<LearningPath> => getLearningPath(params.slug),
  component: LearningPathDetail,
  pendingComponent: () => <StudentPageSkeleton variant="path-detail" />,
});

function LearningPathDetail() {
  const path: LearningPath = Route.useLoaderData();

  return (
    <main className="mx-auto max-w-5xl space-y-6 p-4 sm:p-6 lg:p-8">
      <Link
        to="/student/paths"
        className="inline-flex items-center gap-2 text-sm text-muted-foreground hover:text-foreground"
      >
        <ArrowLeft className="h-4 w-4" />
        All learning paths
      </Link>

      <header className="space-y-3 rounded-2xl border border-border bg-card p-6 sm:p-8">
        <p className="text-sm font-medium uppercase tracking-wide text-primary">
          {path.category}
        </p>
        <h1 className="text-2xl font-bold text-foreground sm:text-3xl">{path.title}</h1>
        <p className="max-w-3xl text-sm leading-6 text-muted-foreground">
          {path.description || path.summary}
        </p>
        <div className="flex flex-wrap gap-4 text-sm text-muted-foreground">
          <span className="inline-flex items-center gap-2">
            <BookOpen className="h-4 w-4" />
            {path.course_count} courses
          </span>
          <span className="inline-flex items-center gap-2">
            <Clock3 className="h-4 w-4" />
            {path.duration || "Flexible schedule"}
          </span>
          <span>{path.level}</span>
        </div>
        {path.skills.length > 0 && (
          <div className="flex flex-wrap gap-2 pt-1">
            {path.skills.map((skill) => (
              <span
                key={skill}
                className="rounded-full bg-secondary px-3 py-1 text-xs text-secondary-foreground"
              >
                {skill}
              </span>
            ))}
          </div>
        )}
      </header>

      <section className="space-y-3">
        <h2 className="text-lg font-semibold text-foreground">Courses in this path</h2>
        {path.courses.length === 0 ? (
          <p className="rounded-xl border border-border bg-card p-5 text-sm text-muted-foreground">
            Courses for this path are being prepared.
          </p>
        ) : (
          <ol className="space-y-3">
            {path.courses.map((course, index) => (
              <li key={course.id}>
                <Link
                  to="/student/course/$slug"
                  params={{ slug: course.slug }}
                  className="flex items-start gap-4 rounded-xl border border-border bg-card p-4 transition-colors hover:border-primary/40 hover:bg-secondary/30"
                >
                  <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-primary/10 text-sm font-semibold text-primary">
                    {index + 1}
                  </span>
                  <span className="min-w-0 flex-1">
                    <span className="block font-medium text-foreground">{course.title}</span>
                    <span className="mt-1 block text-sm text-muted-foreground">
                      {course.summary}
                    </span>
                  </span>
                  <span className="shrink-0 text-xs text-muted-foreground">{course.level}</span>
                </Link>
              </li>
            ))}
          </ol>
        )}
      </section>
    </main>
  );
}
