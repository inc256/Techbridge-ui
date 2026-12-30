import { Skeleton } from "./ui/skeleton";

export function StudentCourseDetailsSkeleton() {
  return (
    <div
      className="mx-auto w-full max-w-[1400px] space-y-8"
      aria-busy="true"
      aria-label="Loading course details"
    >
      <Skeleton className="h-4 w-56 max-w-full" />
      <div className="grid gap-8 lg:grid-cols-[1.6fr_1fr]">
        <div className="space-y-6">
          <Skeleton className="aspect-video w-full rounded-3xl" />
          <div className="flex gap-2">
            <Skeleton className="h-7 w-24 rounded-full" />
            <Skeleton className="h-7 w-20 rounded-full" />
          </div>
          <Skeleton className="h-10 w-[80%] max-w-full" />
          <div className="space-y-2">
            <Skeleton className="h-4 w-full" />
            <Skeleton className="h-4 w-[85%]" />
          </div>
          <div className="space-y-3 border-t border-border pt-6">
            <Skeleton className="h-6 w-40" />
            <Skeleton className="h-16 w-full rounded-xl" />
            <Skeleton className="h-16 w-full rounded-xl" />
          </div>
        </div>
        <aside className="h-fit space-y-5 rounded-2xl border border-border bg-card p-6">
          <Skeleton className="h-9 w-36" />
          <Skeleton className="h-12 w-full rounded-xl" />
          <div className="space-y-4 border-t border-border pt-5">
            {[0, 1, 2, 3].map((item) => (
              <Skeleton key={item} className="h-5 w-full" />
            ))}
          </div>
        </aside>
      </div>
      <section className="space-y-4 border-t border-border pt-6">
        <Skeleton className="h-7 w-48" />
        {[0, 1, 2, 3].map((item) => (
          <Skeleton key={item} className="h-14 w-full rounded-xl" />
        ))}
      </section>
    </div>
  );
}

export function StudentCourseStudySkeleton() {
  return (
    <div className="student-study-page" aria-busy="true" aria-label="Loading course study">
      <div className="student-study-columns has-outline">
        <aside className="student-study-sidebar hidden md:flex" aria-hidden="true">
          <div className="student-study-sidebar-header">
            <Skeleton className="h-6 w-40" />
            <div className="mt-5 space-y-3">
              <div className="flex items-center justify-between gap-3">
                <Skeleton className="h-3 w-36" />
                <Skeleton className="h-3 w-8" />
              </div>
              <Skeleton className="h-1.5 w-full rounded-full" />
            </div>
          </div>
          <div className="student-study-sidebar-scroll">
            {[0, 1, 2, 3].map((section) => (
              <div key={section} className="space-y-3 rounded-lg border border-border p-3">
                <Skeleton className="h-4 w-[85%]" />
                <Skeleton className="h-3 w-28" />
                {[0, 1, 2].map((lesson) => (
                  <div key={lesson} className="flex items-center gap-2 px-1 py-1">
                    <Skeleton className="h-[18px] w-[18px] shrink-0 rounded-sm" />
                    <Skeleton className="h-3 min-w-0 flex-1" />
                    <Skeleton className="h-3 w-8 shrink-0" />
                  </div>
                ))}
              </div>
            ))}
          </div>
        </aside>
        <div className="student-study-main-column">
          <div className="student-study-scroll">
            <Skeleton className="student-study-video w-full rounded-none" />
            <section className="student-study-content">
              <div className="student-study-tabs">
                {[0, 1, 2, 3, 4].map((item) => (
                  <Skeleton key={item} className="my-5 h-4 w-20 shrink-0" />
                ))}
              </div>
              <div className="student-study-course-info space-y-6">
                <Skeleton className="h-9 w-[70%] max-w-full" />
                <div className="flex flex-wrap gap-4">
                  {[0, 1, 2].map((item) => (
                    <Skeleton key={item} className="h-16 w-32 max-w-[30%] rounded-xl" />
                  ))}
                </div>
                <div className="space-y-3">
                  <Skeleton className="h-5 w-36" />
                  <Skeleton className="h-4 w-full" />
                  <Skeleton className="h-4 w-[80%]" />
                </div>
                <div className="flex items-center gap-3 border-t border-border pt-5">
                  <Skeleton className="h-12 w-12 shrink-0 rounded-full" />
                  <div className="space-y-2">
                    <Skeleton className="h-4 w-32" />
                    <Skeleton className="h-3 w-48 max-w-full" />
                  </div>
                </div>
              </div>
            </section>
          </div>
        </div>
      </div>
    </div>
  );
}
