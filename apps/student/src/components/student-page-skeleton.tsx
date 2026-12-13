import { Skeleton } from "@/components/ui/skeleton";

export function StudentPageSkeleton({
  variant = "list",
}: {
  variant?: "list" | "profile" | "table" | "assignments" | "forum" | "chat";
}) {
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
        className="student-forum-page-skeleton h-full w-full"
        aria-busy="true"
        aria-label="Loading forum"
      >
        <div className="grid h-full min-h-[420px] grid-cols-1 bg-card min-[901px]:grid-cols-[380px_1fr]">
          <aside className="flex h-full flex-col max-[900px]:border-b max-[900px]:border-border min-[901px]:border-r min-[901px]:border-border">
            <div className="border-b border-border p-4 sm:p-5">
              <Skeleton className="h-12 w-full rounded-lg" />
            </div>
            <div className="flex flex-col">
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
          <main className="hidden min-h-0 flex-col overflow-hidden min-[901px]:flex">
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
