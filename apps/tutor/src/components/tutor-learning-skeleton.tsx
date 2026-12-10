import { Skeleton } from "@/components/ui/skeleton";

export function TutorLearningSkeleton({
  variant = "catalog",
}: {
  variant?: "catalog" | "course" | "study";
}) {
  const label =
    variant === "catalog"
      ? "Loading tutor learning"
      : variant === "course"
        ? "Loading course details"
        : "Loading course study page";

  return (
    <div
      className="mx-auto w-full max-w-[1200px] space-y-6 px-1 pb-24 sm:px-2 lg:pb-8"
      aria-busy="true"
      aria-label={label}
    >
      <header className="space-y-3 rounded-xl border border-border bg-card p-5 sm:p-7">
        <Skeleton className="h-7 w-56 max-w-full" />
        <Skeleton className="h-4 w-[70%] max-w-[520px]" />
      </header>

      {variant === "catalog" ? (
        <div className="space-y-8">
          <section className="space-y-4">
            <Skeleton className="h-6 w-52" />
            <article className="flex h-[200px] max-w-[800px] overflow-hidden rounded-xl border border-border bg-card">
              <Skeleton className="h-full w-[280px] shrink-0 rounded-none" />
              <div className="flex flex-1 flex-col justify-center gap-3 p-6">
                <Skeleton className="h-6 w-[65%]" />
                <Skeleton className="h-4 w-[45%]" />
                <Skeleton className="h-2 w-full rounded-full" />
                <Skeleton className="h-9 w-36 rounded-md" />
              </div>
            </article>
          </section>
          <section className="space-y-4">
            <Skeleton className="h-6 w-60" />
            <div className="space-y-4 rounded-lg border border-border bg-card p-5">
              <div className="flex gap-3">
                <Skeleton className="h-11 flex-1 rounded-md" />
                <Skeleton className="h-11 w-36 rounded-md" />
                <Skeleton className="h-11 w-28 rounded-md" />
              </div>
              <div className="flex gap-3">
                {[0, 1, 2].map((pill) => (
                  <Skeleton key={pill} className="h-9 w-28 rounded-full" />
                ))}
              </div>
            </div>
            <div className="grid gap-6 md:grid-cols-2 xl:grid-cols-3">
              {[0, 1, 2].map((card) => (
                <article
                  key={card}
                  className="overflow-hidden rounded-xl border border-border bg-card"
                >
                  <Skeleton className="aspect-video w-full rounded-none" />
                  <div className="space-y-3 p-5">
                    <Skeleton className="h-5 w-[75%]" />
                    <Skeleton className="h-4 w-[50%]" />
                    <Skeleton className="h-4 w-full" />
                    <Skeleton className="h-9 w-32 rounded-md" />
                  </div>
                </article>
              ))}
            </div>
          </section>
        </div>
      ) : variant === "course" ? (
        <>
          <div className="grid gap-6 lg:grid-cols-[minmax(0,2fr)_minmax(260px,1fr)]">
            <section className="space-y-4 rounded-xl border border-border bg-card p-5 sm:p-7">
              <Skeleton className="h-4 w-28" />
              <Skeleton className="h-8 w-[75%]" />
              <Skeleton className="h-4 w-[90%]" />
              <Skeleton className="h-4 w-[65%]" />
              <Skeleton className="mt-5 h-10 w-44 rounded-lg" />
            </section>
            <Skeleton className="min-h-56 w-full rounded-xl" />
          </div>
          <section className="space-y-4 rounded-xl border border-border bg-card p-5 sm:p-7">
            <Skeleton className="h-5 w-40" />
            {[0, 1, 2].map((item) => (
              <Skeleton key={item} className="h-14 w-full rounded-lg" />
            ))}
          </section>
        </>
      ) : (
        <div className="grid gap-6 lg:grid-cols-[minmax(0,2fr)_minmax(260px,1fr)]">
          <Skeleton className="min-h-[420px] w-full rounded-xl" />
          <section className="space-y-3 rounded-xl border border-border bg-card p-5">
            <Skeleton className="h-5 w-36" />
            {[0, 1, 2, 3, 4].map((item) => (
              <Skeleton key={item} className="h-12 w-full rounded-lg" />
            ))}
          </section>
        </div>
      )}
    </div>
  );
}
