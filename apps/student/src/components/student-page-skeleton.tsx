import { Skeleton } from "@/components/ui/skeleton";

export function StudentPageSkeleton({
  variant = "list",
}: {
  variant?:
    | "list"
    | "profile"
    | "table"
    | "assignments"
    | "forum"
    | "chat"
    | "opportunities"
    | "paths"
    | "learning"
    | "articles"
    | "course-picker"
    | "bookmarks"
    | "certificates"
    | "payments"
    | "achievements"
    | "tutor-profile"
    | "path-detail";
}) {
  if (variant === "tutor-profile") {
    return (
      <div
        className="student-page-skeleton mx-auto w-full max-w-[1400px] space-y-8 p-4 sm:p-6 lg:p-8"
        aria-busy="true"
        aria-label="Loading tutor profile"
      >
        <Skeleton className="h-4 w-36" />
        <section className="flex flex-col gap-6 rounded-2xl border border-border bg-card p-5 sm:flex-row sm:p-8">
          <Skeleton className="h-28 w-28 shrink-0 rounded-full sm:h-32 sm:w-32" />
          <div className="min-w-0 flex-1 space-y-4">
            <Skeleton className="h-8 w-64 max-w-full" />
            <Skeleton className="h-4 w-72 max-w-full" />
            <Skeleton className="h-4 w-32" />
            <div className="space-y-2 pt-2">
              <Skeleton className="h-4 w-full" />
              <Skeleton className="h-4 w-[90%]" />
              <Skeleton className="h-4 w-[72%]" />
            </div>
            <div className="flex flex-wrap gap-2 pt-2">
              {[0, 1, 2, 3].map((item) => (
                <Skeleton key={item} className="h-7 w-24 rounded-full" />
              ))}
            </div>
          </div>
        </section>
        <section className="grid gap-8 lg:grid-cols-[minmax(0,1.4fr)_minmax(280px,0.8fr)]">
          <div className="space-y-4 rounded-2xl border border-border bg-card p-5 sm:p-7">
            <Skeleton className="h-6 w-40" />
            <Skeleton className="h-4 w-full" />
            <Skeleton className="h-4 w-[85%]" />
            <Skeleton className="h-4 w-[68%]" />
          </div>
          <div className="space-y-4 rounded-2xl border border-border bg-card p-5 sm:p-7">
            <Skeleton className="h-6 w-36" />
            {[0, 1, 2].map((item) => (
              <div key={item} className="flex items-center gap-3">
                <Skeleton className="h-9 w-9 shrink-0 rounded-full" />
                <Skeleton className="h-4 w-4/5" />
              </div>
            ))}
          </div>
        </section>
        <section className="space-y-4">
          <Skeleton className="h-7 w-56 max-w-full" />
          <div className="grid gap-5 sm:grid-cols-2 xl:grid-cols-3">
            {[0, 1, 2].map((item) => (
              <div key={item} className="overflow-hidden rounded-xl border border-border bg-card">
                <Skeleton className="h-44 w-full rounded-none" />
                <div className="space-y-3 p-4">
                  <Skeleton className="h-5 w-3/4" />
                  <Skeleton className="h-4 w-1/2" />
                  <Skeleton className="h-9 w-28 rounded-lg" />
                </div>
              </div>
            ))}
          </div>
        </section>
      </div>
    );
  }

  if (variant === "path-detail") {
    return (
      <div
        className="student-page-skeleton mx-auto w-full max-w-5xl space-y-6 p-4 sm:p-6 lg:p-8"
        aria-busy="true"
        aria-label="Loading learning path"
      >
        <Skeleton className="h-4 w-36" />
        <section className="space-y-4 rounded-2xl border border-border bg-card p-6 sm:p-8">
          <Skeleton className="h-4 w-28" />
          <Skeleton className="h-9 w-3/4 max-w-[520px]" />
          <Skeleton className="h-4 w-full max-w-3xl" />
          <Skeleton className="h-4 w-[82%] max-w-2xl" />
          <div className="flex flex-wrap gap-5 pt-1">
            {[0, 1, 2].map((item) => (
              <Skeleton key={item} className="h-4 w-28" />
            ))}
          </div>
          <div className="flex flex-wrap gap-2 pt-1">
            {[0, 1, 2, 3].map((item) => (
              <Skeleton key={item} className="h-7 w-24 rounded-full" />
            ))}
          </div>
        </section>
        <section className="space-y-4">
          <Skeleton className="h-7 w-48" />
          {[0, 1, 2, 3].map((item) => (
            <article
              key={item}
              className="flex items-center gap-4 rounded-xl border border-border bg-card p-4 sm:p-5"
            >
              <Skeleton className="h-10 w-10 shrink-0 rounded-full" />
              <div className="min-w-0 flex-1 space-y-2">
                <Skeleton className="h-5 w-2/3 max-w-[360px]" />
                <Skeleton className="h-4 w-1/2 max-w-[260px]" />
              </div>
              <Skeleton className="hidden h-8 w-20 rounded-lg sm:block" />
            </article>
          ))}
        </section>
      </div>
    );
  }

  if (variant === "chat") {
    return (
      <div
        className="student-chat-page-skeleton flex h-full min-h-0 w-full flex-col overflow-hidden bg-card"
        aria-busy="true"
        aria-label="Loading chat"
      >
        <header className="flex h-20 shrink-0 items-center justify-between border-b border-border px-4 sm:px-8">
          <div className="flex min-w-0 items-center gap-3 sm:gap-6">
            <Skeleton className="h-6 w-6 shrink-0 rounded" />
            <Skeleton className="h-12 w-12 shrink-0 rounded-full" />
            <div className="space-y-2">
              <Skeleton className="h-5 w-32 sm:w-[180px]" />
              <Skeleton className="h-3.5 w-24" />
            </div>
          </div>
          <div className="hidden items-center gap-6 sm:flex">
            <Skeleton className="h-4 w-16" />
            <Skeleton className="h-5 w-5 rounded" />
            <Skeleton className="h-5 w-5 rounded" />
          </div>
        </header>

        <main className="flex min-h-0 flex-1 flex-col gap-5 overflow-hidden p-4 sm:p-8">
          {[0, 1, 2].map((item) => (
            <div key={item} className="flex w-full justify-end">
              <div className="flex w-[90%] max-w-[450px] flex-col gap-4 rounded-lg bg-secondary/50 p-4 sm:w-full sm:px-5">
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-3">
                    <Skeleton className="h-8 w-8 shrink-0 rounded-full" />
                    <Skeleton className="h-3.5 w-10" />
                  </div>
                  <div className="flex items-center gap-2">
                    <Skeleton className="h-3 w-16 sm:w-20" />
                    <Skeleton className="h-4 w-4 rounded" />
                    <Skeleton className="h-4 w-4 rounded" />
                  </div>
                </div>
                <Skeleton
                  className={`h-[18px] ${item === 0 ? "w-[90%]" : item === 1 ? "w-[40%]" : "w-[30%]"}`}
                />
              </div>
            </div>
          ))}
        </main>

        <footer className="flex shrink-0 items-center gap-4 border-t border-border p-4 sm:px-8 sm:py-6">
          <Skeleton className="h-14 flex-1 rounded-full" />
          <Skeleton className="h-8 w-8 rounded" />
        </footer>
      </div>
    );
  }

  if (variant === "forum") {
    return (
      <div
        className="student-forum-page-skeleton h-full min-h-0 w-full overflow-hidden"
        aria-busy="true"
        aria-label="Loading forum"
      >
        <div className="flex h-full min-h-0 flex-col bg-card min-[901px]:flex-row">
          <aside className="flex h-full min-h-0 flex-col overflow-hidden max-[900px]:border-b max-[900px]:border-border min-[901px]:w-[min(380px,40%)] min-[901px]:shrink-0 min-[901px]:border-r min-[901px]:border-border">
            <div className="border-b border-border p-4 sm:p-5">
              <Skeleton className="h-12 w-full rounded-lg" />
            </div>
            <div className="min-h-0 flex-1 overflow-hidden">
              {[0, 1, 2, 3, 4].map((item) => (
                <div
                  key={item}
                  className="flex items-start gap-4 border-b border-border px-4 py-4 sm:px-5 sm:py-6"
                  style={{ opacity: item === 1 ? 0.5 : item === 2 ? 0.3 : 1 }}
                >
                  <Skeleton className="h-10 w-10 shrink-0 rounded-full" />
                  <div className="min-w-0 flex-1 space-y-2 pt-0.5">
                    <div className="flex items-center justify-between gap-3">
                      <Skeleton className={`h-4 ${item === 1 ? "w-[40%]" : "w-[60%]"}`} />
                      <Skeleton className="h-3 w-10" />
                    </div>
                    <Skeleton className={`h-3.5 ${item === 1 ? "w-[70%]" : "w-[90%]"}`} />
                  </div>
                </div>
              ))}
            </div>
          </aside>
          <main className="hidden min-h-0 min-w-0 flex-1 flex-col overflow-hidden min-[901px]:flex">
            <header className="flex flex-col items-center px-8 py-16 text-center">
              <Skeleton className="mb-6 h-[90px] w-[90px] rounded-full" />
              <Skeleton className="mb-4 h-8 w-[300px] max-w-[70%]" />
              <Skeleton className="mb-8 h-4 w-[180px]" />
              <Skeleton className="h-12 w-[220px] rounded-full" />
            </header>
            <div className="border-t border-border">
              {[0, 1, 2].map((item) => (
                <div
                  key={item}
                  className="flex items-center gap-6 border-b border-border px-8 py-6"
                  style={{ opacity: item === 1 ? 0.5 : item === 2 ? 0.3 : 1 }}
                >
                  <Skeleton className="h-12 w-12 shrink-0 rounded-full" />
                  <div className="flex-1 space-y-2">
                    <Skeleton
                      className={`h-[18px] ${item === 1 ? "w-[45%]" : item === 2 ? "w-[35%]" : "w-[30%]"}`}
                    />
                    <Skeleton
                      className={`h-3.5 ${item === 1 ? "w-[40%]" : item === 2 ? "w-[55%]" : "w-[60%]"}`}
                    />
                  </div>
                  <div className="flex min-w-20 flex-col items-end gap-2">
                    <Skeleton className="h-3 w-12" />
                    <Skeleton className="h-6 w-6 rounded-full" />
                  </div>
                </div>
              ))}
            </div>
          </main>
        </div>
      </div>
    );
  }

  if (variant === "opportunities") {
    return (
      <div
        className="student-page-skeleton mx-auto w-full max-w-7xl space-y-6"
        aria-busy="true"
        aria-label="Loading opportunities"
      >
        <header className="rounded-2xl border border-border bg-card p-5 sm:p-7">
          <div className="space-y-2">
            <Skeleton className="h-8 w-56 max-w-full" />
            <Skeleton className="h-4 w-80 max-w-full" />
          </div>
          <div className="mt-5 flex gap-2">
            <Skeleton className="h-10 w-24 rounded-xl" />
            <Skeleton className="h-10 w-32 rounded-xl" />
          </div>
        </header>
        <div className="flex flex-col gap-3 sm:flex-row">
          <Skeleton className="h-11 flex-1 rounded-xl" />
          <Skeleton className="h-11 w-full rounded-xl sm:w-40" />
        </div>
        <section className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
          {[0, 1, 2, 3, 4, 5].map((item) => (
            <article key={item} className="space-y-4 rounded-2xl border border-border bg-card p-5">
              <div className="flex items-start justify-between gap-3">
                <div className="min-w-0 flex-1 space-y-2">
                  <Skeleton className="h-3 w-24" />
                  <Skeleton className="h-5 w-3/4" />
                  <Skeleton className="h-4 w-1/2" />
                </div>
                <Skeleton className="h-5 w-5 shrink-0 rounded" />
              </div>
              <div className="space-y-2">
                <Skeleton className="h-4 w-full" />
                <Skeleton className="h-4 w-5/6" />
                <Skeleton className="h-4 w-2/3" />
              </div>
              <div className="space-y-2 border-t border-border pt-3">
                <Skeleton className="h-3 w-32" />
                <Skeleton className="h-3 w-40" />
              </div>
            </article>
          ))}
        </section>
      </div>
    );
  }

  if (variant === "paths") {
    return (
      <div
        className="student-page-skeleton mx-auto w-full max-w-7xl space-y-6"
        aria-busy="true"
        aria-label="Loading learning paths"
      >
        <header className="flex flex-col justify-between gap-3 sm:flex-row sm:items-end">
          <div className="space-y-2">
            <Skeleton className="h-8 w-64 max-w-full" />
            <Skeleton className="h-4 w-96 max-w-full" />
          </div>
          <Skeleton className="h-7 w-24 rounded-full" />
        </header>
        <section className="grid gap-4 sm:grid-cols-2 sm:gap-6">
          {[0, 1, 2, 3].map((item) => (
            <article
              key={item}
              className="overflow-hidden rounded-2xl border border-border bg-card"
            >
              <Skeleton className="h-8 w-full rounded-none" />
              <div className="space-y-4 p-4 sm:p-6">
                <div className="flex items-start justify-between gap-3">
                  <div className="flex-1 space-y-2">
                    <Skeleton className="h-4 w-32" />
                    <Skeleton className="h-6 w-3/4" />
                  </div>
                  <Skeleton className="h-6 w-20 rounded-full" />
                </div>
                <div className="space-y-2">
                  <Skeleton className="h-4 w-full" />
                  <Skeleton className="h-4 w-5/6" />
                </div>
                <Skeleton className="h-2 w-full rounded-full" />
                <div className="grid grid-cols-3 gap-3 border-t border-border pt-4">
                  <Skeleton className="h-10 rounded-lg" />
                  <Skeleton className="h-10 rounded-lg" />
                  <Skeleton className="h-10 rounded-lg" />
                </div>
                <Skeleton className="h-10 w-full rounded-xl" />
              </div>
            </article>
          ))}
        </section>
      </div>
    );
  }

  if (variant === "learning") {
    return (
      <div
        className="student-page-skeleton mx-auto w-full max-w-7xl space-y-6"
        aria-busy="true"
        aria-label="Loading your learning"
      >
        <header className="flex flex-col justify-between gap-3 sm:flex-row sm:items-end">
          <div className="space-y-2">
            <Skeleton className="h-8 w-56 max-w-full" />
            <Skeleton className="h-4 w-96 max-w-full" />
          </div>
          <Skeleton className="h-7 w-24 rounded-full" />
        </header>
        <div className="flex gap-2 overflow-hidden rounded-xl border border-border bg-card p-2">
          {[0, 1, 2].map((item) => (
            <Skeleton key={item} className="h-10 w-32 shrink-0 rounded-lg" />
          ))}
        </div>
        <section className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
          {[0, 1, 2, 3, 4, 5].map((item) => (
            <article key={item} className="overflow-hidden rounded-xl border border-border bg-card">
              <Skeleton className="h-40 w-full rounded-none" />
              <div className="space-y-3 p-4">
                <Skeleton className="h-5 w-3/4" />
                <Skeleton className="h-4 w-1/2" />
                <Skeleton className="h-2 w-full rounded-full" />
                <div className="flex justify-between">
                  <Skeleton className="h-4 w-20" />
                  <Skeleton className="h-9 w-28 rounded-lg" />
                </div>
              </div>
            </article>
          ))}
        </section>
      </div>
    );
  }

  if (variant === "articles") {
    return (
      <div
        className="student-page-skeleton mx-auto w-full max-w-6xl space-y-6"
        aria-busy="true"
        aria-label="Loading articles"
      >
        <header className="rounded-2xl border border-border bg-card p-5 sm:p-7">
          <div className="flex items-start gap-3">
            <Skeleton className="h-12 w-12 shrink-0 rounded-xl" />
            <div className="space-y-2">
              <Skeleton className="h-7 w-56 max-w-full" />
              <Skeleton className="h-4 w-80 max-w-full" />
            </div>
          </div>
        </header>
        <section className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
          {[0, 1, 2, 3, 4, 5].map((item) => (
            <article key={item} className="space-y-3 rounded-2xl border border-border bg-card p-5">
              <Skeleton className="h-4 w-24" />
              <Skeleton className="h-6 w-4/5" />
              <div className="space-y-2">
                <Skeleton className="h-4 w-full" />
                <Skeleton className="h-4 w-full" />
                <Skeleton className="h-4 w-3/4" />
              </div>
              <Skeleton className="h-4 w-28" />
            </article>
          ))}
        </section>
      </div>
    );
  }

  if (variant === "course-picker") {
    return (
      <div
        className="student-page-skeleton mx-auto w-full max-w-7xl space-y-6"
        aria-busy="true"
        aria-label="Loading enrolled courses"
      >
        <header className="flex flex-wrap items-end justify-between gap-3">
          <div className="space-y-2">
            <Skeleton className="h-7 w-80 max-w-full" />
            <Skeleton className="h-4 w-96 max-w-full" />
          </div>
          <Skeleton className="h-10 w-32 rounded-xl" />
        </header>
        <section className="grid gap-4 md:grid-cols-2">
          {[0, 1, 2, 3].map((item) => (
            <article
              key={item}
              className="flex items-center gap-3 rounded-xl border border-border bg-card p-3"
            >
              <Skeleton className="h-20 w-28 shrink-0 rounded-xl" />
              <div className="min-w-0 flex-1 space-y-2">
                <Skeleton className="h-3 w-24" />
                <Skeleton className="h-5 w-4/5" />
                <Skeleton className="h-4 w-28" />
              </div>
              <Skeleton className="h-4 w-4 shrink-0 rounded" />
            </article>
          ))}
        </section>
      </div>
    );
  }

  if (variant === "bookmarks" || variant === "certificates") {
    const isCertificates = variant === "certificates";
    return (
      <div
        className="student-page-skeleton mx-auto w-full max-w-7xl space-y-6"
        aria-busy="true"
        aria-label={isCertificates ? "Loading certificates" : "Loading bookmarks"}
      >
        <header className="flex flex-col justify-between gap-3 sm:flex-row sm:items-end">
          <div className="space-y-2">
            <Skeleton className="h-8 w-56 max-w-full" />
            <Skeleton className="h-4 w-80 max-w-full" />
          </div>
          <Skeleton className="h-10 w-32 rounded-lg" />
        </header>
        <section className="grid grid-cols-2 gap-3 sm:grid-cols-4">
          {[0, 1, 2, 3].map((item) => (
            <article key={item} className="rounded-xl border border-border bg-card p-4">
              <Skeleton className="h-7 w-12" />
              <Skeleton className="mt-2 h-4 w-24" />
            </article>
          ))}
        </section>
        <section
          className={`grid gap-4 ${isCertificates ? "lg:grid-cols-2" : "sm:grid-cols-2 xl:grid-cols-4"}`}
        >
          {[0, 1, 2, 3].map((item) => (
            <article key={item} className="overflow-hidden rounded-xl border border-border bg-card">
              <Skeleton
                className={isCertificates ? "h-52 w-full rounded-none" : "h-36 w-full rounded-none"}
              />
              <div className="space-y-3 p-4">
                <Skeleton className="h-5 w-3/4" />
                <Skeleton className="h-4 w-1/2" />
                <Skeleton className="h-9 w-full rounded-lg" />
              </div>
            </article>
          ))}
        </section>
      </div>
    );
  }

  if (variant === "payments") {
    return (
      <div
        className="student-page-skeleton mx-auto w-full max-w-7xl space-y-6"
        aria-busy="true"
        aria-label="Loading payments"
      >
        <header className="space-y-2">
          <Skeleton className="h-8 w-48" />
          <Skeleton className="h-4 w-80 max-w-full" />
        </header>
        <div className="grid gap-4 md:grid-cols-2">
          <article className="space-y-3 rounded-xl border border-border bg-card p-5">
            <Skeleton className="h-4 w-32" />
            <Skeleton className="h-8 w-40" />
            <Skeleton className="h-4 w-56 max-w-full" />
          </article>
          <article className="space-y-3 rounded-xl border border-border bg-card p-5">
            <Skeleton className="h-4 w-28" />
            <Skeleton className="h-8 w-32" />
            <Skeleton className="h-4 w-48 max-w-full" />
          </article>
        </div>
        <section className="overflow-hidden rounded-xl border border-border bg-card">
          <div className="border-b border-border p-4">
            <Skeleton className="h-5 w-40" />
          </div>
          {[0, 1, 2, 3].map((item) => (
            <div
              key={item}
              className="flex items-center justify-between gap-4 border-b border-border p-4 last:border-b-0"
            >
              <div className="flex min-w-0 items-center gap-3">
                <Skeleton className="h-10 w-10 shrink-0 rounded-lg" />
                <div className="space-y-2">
                  <Skeleton className="h-4 w-40 max-w-full" />
                  <Skeleton className="h-3 w-28" />
                </div>
              </div>
              <Skeleton className="h-5 w-20 shrink-0" />
            </div>
          ))}
        </section>
      </div>
    );
  }

  if (variant === "achievements") {
    return (
      <div
        className="student-page-skeleton mx-auto flex w-full max-w-[1200px] flex-col gap-5"
        aria-busy="true"
        aria-label="Loading stats and activities"
      >
        <section className="grid grid-cols-2 gap-3 sm:grid-cols-4">
          {[0, 1, 2, 3, 4, 5, 6, 7].map((item) => (
            <article
              key={item}
              className="flex min-h-[122px] flex-col justify-between rounded-xl border border-border bg-card p-4 sm:p-5"
            >
              <div className="flex items-start justify-between">
                <Skeleton className="h-9 w-20" />
                <Skeleton className="h-6 w-6 rounded-full" />
              </div>
              <Skeleton className="h-4 w-3/4" />
            </article>
          ))}
        </section>
        <section className="space-y-4 rounded-xl border border-border bg-card p-4 sm:p-5">
          <div className="flex items-center gap-3 border-b border-border pb-4">
            <Skeleton className="h-10 w-10 rounded-lg" />
            <div className="space-y-2">
              <Skeleton className="h-5 w-56 max-w-full" />
              <Skeleton className="h-4 w-64 max-w-full" />
            </div>
          </div>
          <div className="grid gap-4 lg:grid-cols-2">
            {[0, 1].map((course) => (
              <article key={course} className="overflow-hidden rounded-lg border border-border">
                <div className="flex justify-between bg-secondary/50 px-4 py-3">
                  <Skeleton className="h-5 w-2/3" />
                  <Skeleton className="h-4 w-16" />
                </div>
                {[0, 1, 2].map((member) => (
                  <div
                    key={member}
                    className="flex items-center gap-3 border-t border-border px-4 py-3"
                  >
                    <Skeleton className="h-5 w-8" />
                    <Skeleton className="h-9 w-9 rounded-full" />
                    <Skeleton className="h-4 min-w-0 flex-1" />
                    <Skeleton className="h-4 w-16" />
                  </div>
                ))}
              </article>
            ))}
          </div>
        </section>
        <section className="space-y-4 rounded-xl border border-border bg-card p-4 sm:p-5">
          <div className="space-y-2">
            <Skeleton className="h-6 w-48" />
            <Skeleton className="h-4 w-72 max-w-full" />
          </div>
          <div className="grid gap-3 sm:grid-cols-2">
            {[0, 1].map((item) => (
              <article key={item} className="space-y-3 rounded-lg border border-border p-4">
                <Skeleton className="h-4 w-28" />
                <Skeleton className="h-5 w-3/4" />
                <Skeleton className="h-4 w-full" />
                <Skeleton className="h-4 w-2/3" />
              </article>
            ))}
          </div>
        </section>
      </div>
    );
  }

  return (
    <div
      className="student-page-skeleton w-full max-w-[1400px] space-y-5"
      aria-busy="true"
      aria-label="Loading page"
    >
      <div className="space-y-2">
        <Skeleton className="h-8 w-64 max-w-[75%]" />
        <Skeleton className="h-4 w-96 max-w-[65%]" />
      </div>
      {variant === "profile" ? (
        <div className="grid gap-5 min-[1200px]:grid-cols-[1.8fr_1fr]">
          <div className="space-y-4 rounded-xl border border-border p-5 sm:p-6">
            {[0, 1, 2, 3, 4].map((item) => (
              <Skeleton key={item} className="h-12 w-full rounded-lg" />
            ))}
          </div>
          <div className="space-y-4 rounded-xl border border-border p-5 sm:p-6">
            {[0, 1, 2].map((item) => (
              <Skeleton key={item} className="h-16 w-full rounded-lg" />
            ))}
          </div>
        </div>
      ) : variant === "assignments" ? (
        <div className="space-y-4">
          <div className="flex gap-5 border-b border-border pb-3">
            {[0, 1, 2].map((item) => (
              <Skeleton key={item} className="h-5 w-28" />
            ))}
          </div>
          {[0, 1, 2].map((item) => (
            <article
              key={item}
              className="flex gap-4 rounded-xl border border-border bg-card p-4 sm:p-5"
            >
              <Skeleton className="h-20 w-16 shrink-0 rounded-lg" />
              <div className="min-w-0 flex-1 space-y-3">
                <Skeleton className="h-5 w-3/4" />
                <Skeleton className="h-4 w-1/2" />
                <Skeleton className="h-4 w-full" />
                <Skeleton className="h-9 w-28 rounded-lg" />
              </div>
            </article>
          ))}
        </div>
      ) : variant === "table" ? (
        <div className="overflow-hidden rounded-xl border border-border bg-card">
          <div className="flex flex-col gap-3 border-b border-border p-4 sm:flex-row">
            <Skeleton className="h-10 flex-1 rounded-lg" />
            <Skeleton className="h-10 w-full rounded-lg sm:w-40" />
          </div>
          <div className="hidden grid-cols-[2fr_1fr_1fr_1fr] gap-4 border-b border-border bg-muted/40 px-4 py-3 sm:grid">
            {[0, 1, 2, 3].map((item) => (
              <Skeleton key={item} className="h-3 w-3/4" />
            ))}
          </div>
          {[0, 1, 2, 3, 4].map((item) => (
            <div
              key={item}
              className="grid gap-3 border-b border-border px-4 py-4 last:border-b-0 sm:grid-cols-[2fr_1fr_1fr_1fr] sm:items-center sm:gap-4"
            >
              <Skeleton className="h-4 w-4/5" />
              <Skeleton className="h-4 w-2/3" />
              <Skeleton className="h-4 w-1/2" />
              <Skeleton className="h-8 w-24 rounded-lg" />
            </div>
          ))}
        </div>
      ) : (
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {[0, 1, 2, 3, 4, 5].map((item) => (
            <Skeleton key={item} className="h-48 rounded-xl" />
          ))}
        </div>
      )}
    </div>
  );
}
