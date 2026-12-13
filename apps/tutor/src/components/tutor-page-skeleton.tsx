import { Skeleton } from "@/components/ui/skeleton";

export function TutorDashboardSkeleton() {
  return (
    <div
      className="tutor-dashboard-skeleton mx-auto w-full max-w-[1200px] px-1 pb-24 sm:px-2 lg:pb-8"
      aria-busy="true"
      aria-label="Loading tutor dashboard"
    >
      <header className="mb-6 flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between sm:gap-6">
        <div className="space-y-3">
          <Skeleton className="h-9 w-80 max-w-full sm:h-12 sm:w-[520px]" />
          <Skeleton className="h-4 w-[520px] max-w-[85%]" />
        </div>
        <Skeleton className="hidden h-12 w-52 shrink-0 rounded-full sm:block" />
      </header>
      <section className="mb-6 grid grid-cols-2 gap-3 sm:mb-10 sm:grid-cols-4 sm:gap-5">
        {[0, 1, 2, 3].map((item) => (
          <article
            key={item}
            className="flex min-h-[112px] flex-col justify-between rounded-xl border border-border bg-card p-4"
          >
            <div className="flex items-start justify-between">
              <Skeleton className="h-8 w-14" />
              <Skeleton className="h-6 w-6 rounded-full" />
            </div>
            <Skeleton className="mt-2 h-4 w-[70%]" />
          </article>
        ))}
      </section>
      <section className="overflow-hidden rounded-xl border border-border bg-card">
        <div className="border-b border-border px-4 py-4 sm:px-6 sm:py-5">
          <Skeleton className="h-5 w-40" />
        </div>
        {[0, 1, 2].map((item) => (
          <div
            key={item}
            className="flex items-center border-b border-border px-4 py-4 last:border-b-0 sm:px-6 sm:py-5"
          >
            <Skeleton className="mr-3 h-[70px] w-[70px] shrink-0 rounded-lg sm:mr-5 sm:h-[65px] sm:w-[100px]" />
            <div className="min-w-0 flex-1 space-y-2">
              <Skeleton className="h-5 w-[55%]" />
              <Skeleton className="h-3.5 w-[30%]" />
              <Skeleton className="h-5 w-20 rounded" />
            </div>
            <Skeleton className="ml-3 h-4 w-4 rounded" />
          </div>
        ))}
      </section>
    </div>
  );
}

export function TutorPageSkeleton({
  variant = "table",
}: {
  variant?: "table" | "students" | "certificates" | "builder" | "courses" | "analytics";
}) {
  if (variant === "builder") {
    return (
      <div
        className="tutor-page-skeleton mx-auto w-full max-w-[1200px] px-1 pb-24 sm:px-2 lg:pb-8"
        aria-busy="true"
        aria-label="Loading course builder"
      >
        <div className="mb-6 flex gap-2 overflow-hidden rounded-xl border border-border bg-card p-2">
          {[0, 1, 2, 3].map((item) => (
            <Skeleton key={item} className="h-10 w-32 shrink-0 rounded-lg" />
          ))}
        </div>
        <section className="rounded-xl border border-border bg-card p-4 sm:p-8">
          <Skeleton className="mb-6 h-6 w-24" />
          <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
            {[0, 1, 2, 3].map((item) => (
              <div key={item} className="space-y-2">
                <Skeleton className="h-4 w-28" />
                <Skeleton className="h-12 w-full rounded-lg" />
              </div>
            ))}
          </div>
        </section>
      </div>
    );
  }

  if (variant === "courses") {
    return (
      <div
        className="tutor-page-skeleton mx-auto w-full max-w-[1200px] space-y-5 px-1 pb-24 sm:px-2 lg:pb-8"
        aria-busy="true"
        aria-label="Loading courses"
      >
        <header className="rounded-xl border border-border bg-card p-5 sm:p-7">
          <Skeleton className="h-7 w-48" />
          <Skeleton className="mt-3 h-4 w-72 max-w-full" />
        </header>
        {[0, 1, 2].map((item) => (
          <div
            key={item}
            className="flex items-center gap-4 rounded-xl border border-border bg-card p-4 sm:p-6"
          >
            <Skeleton className="h-20 w-20 shrink-0 rounded-lg sm:h-24 sm:w-36" />
            <div className="min-w-0 flex-1 space-y-3">
              <Skeleton className="h-5 w-1/2" />
              <Skeleton className="h-4 w-1/3" />
              <Skeleton className="h-5 w-24 rounded" />
            </div>
          </div>
        ))}
      </div>
    );
  }

  if (variant === "analytics") {
    return (
      <div
        className="tutor-page-skeleton mx-auto w-full max-w-[1200px] space-y-6 px-1 pb-24 sm:px-2 lg:pb-8"
        aria-busy="true"
        aria-label="Loading analytics"
      >
        <header className="space-y-3">
          <Skeleton className="h-8 w-64" />
          <Skeleton className="h-4 w-96 max-w-full" />
        </header>
        <section className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {[0, 1, 2, 3].map((item) => (
            <Skeleton key={item} className="h-24 rounded-xl" />
          ))}
        </section>
        <section className="grid gap-5 lg:grid-cols-2">
          <Skeleton className="h-80 rounded-xl" />
          <Skeleton className="h-80 rounded-xl" />
        </section>
      </div>
    );
  }

  const isCertificates = variant === "certificates";
  const isStudents = variant === "students";

  return (
    <div
      className="tutor-page-skeleton mx-auto w-full max-w-[1200px] space-y-6 px-1 pb-24 sm:px-2 lg:pb-8"
      aria-busy="true"
      aria-label={
        isCertificates ? "Loading certificates" : isStudents ? "Loading students" : "Loading content"
      }
    >
      <div className="flex items-center justify-between rounded-2xl border border-border bg-card p-5">
        <div className="space-y-2">
          <Skeleton className="h-6 w-36" />
          <Skeleton className="h-4 w-64 max-w-[70%]" />
        </div>
        {isStudents && <Skeleton className="h-10 w-16 rounded-lg" />}
      </div>
      <div className="flex flex-col gap-4 rounded-2xl border border-border bg-card p-5 md:flex-row md:items-center">
        <Skeleton className="h-12 flex-1 rounded-lg" />
        <div className="flex gap-4">
          <Skeleton className="h-12 w-full rounded-lg md:w-[180px]" />
          <Skeleton className="h-12 w-full rounded-lg md:w-[180px]" />
        </div>
      </div>
      <section className="overflow-hidden rounded-xl border border-border bg-card">
        <div className="grid grid-cols-[1.4fr_2fr_1.5fr_1fr] gap-6 border-b border-border px-6 py-[18px]">
          {[0, 1, 2, 3].map((item) => (
            <Skeleton key={item} className="h-4 w-[70%]" />
          ))}
        </div>
        {[0, 1, 2, 3, 4].map((item) => (
          <div
            key={item}
            className="grid grid-cols-[1.4fr_2fr_1.5fr_1fr] items-center gap-6 border-b border-border px-6 py-5 last:border-b-0"
          >
            {isCertificates ? (
              <>
                <Skeleton className="h-4 w-24" />
                <Skeleton className="h-4 w-[70%]" />
                <Skeleton className="h-4 w-[60%]" />
                <Skeleton className="h-5 w-16 rounded" />
              </>
            ) : (
              <>
                <div className="flex items-center gap-3">
                  <Skeleton className="h-8 w-8 shrink-0 rounded-full" />
                  <Skeleton className="h-4 w-28" />
                </div>
                <Skeleton className="h-4 w-[70%]" />
                <Skeleton className="h-4 w-[75%]" />
                <Skeleton className="h-4 w-10" />
              </>
            )}
          </div>
        ))}
      </section>
    </div>
  );
}
