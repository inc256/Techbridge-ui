import { useRouterState } from "@tanstack/react-router";
import { Skeleton } from "./skeleton";

type PageSkeletonVariant = "dashboard" | "analytics" | "table" | "rows" | "catalog" | "builder" | "form";

type PageSkeletonProps = {
  variant?: PageSkeletonVariant;
  rows?: number;
  columns?: number;
  summaryCards?: number;
  filters?: boolean;
};

function SkeletonGrid({ count, className }: { count: number; className: string }) {
  return (
    <>
      {Array.from({ length: count }, (_, index) => (
        <Skeleton key={index} className={className} />
      ))}
    </>
  );
}

function TableRows({ rows, columns }: { rows: number; columns: number }) {
  return (
    <div className="overflow-hidden rounded-xl border border-border bg-card">
      <div
        className="grid gap-4 border-b border-border bg-secondary/50 px-4 py-3"
        style={{ gridTemplateColumns: `repeat(${columns}, minmax(0, 1fr))` }}
      >
        <SkeletonGrid count={columns} className="h-3 w-3/4" />
      </div>
      {Array.from({ length: rows }, (_, row) => (
        <div
          key={row}
          className="grid items-center gap-4 border-b border-border px-4 py-4 last:border-b-0"
          style={{ gridTemplateColumns: `repeat(${columns}, minmax(0, 1fr))` }}
        >
          <SkeletonGrid count={columns} className="h-4 w-4/5" />
        </div>
      ))}
    </div>
  );
}

export function PageSkeleton(props: PageSkeletonProps = {}) {
  const pathname = useRouterState({ select: (state) => state.location.pathname }).replace(/\/+$/, "");
  const routeVariant: PageSkeletonVariant =
    pathname === "/admin" || pathname === "/admin/dashboard"
      ? "dashboard"
      : pathname === "/admin/reports"
        ? "analytics"
        : pathname === "/admin/learning"
          ? "catalog"
          : pathname === "/admin/course-builder"
            ? "builder"
            : pathname === "/admin/settings"
              ? "form"
              : "table";
  const variant = props.variant ?? routeVariant;
  const rows = props.rows ?? 5;
  const columns = props.columns ?? 5;
  const summaryCards = props.summaryCards ?? 0;
  const filters = props.filters ?? true;

  if (variant === "rows") {
    return (
      <div className="space-y-3 p-4" aria-busy="true" aria-label="Loading content">
        <TableRows rows={rows} columns={columns} />
      </div>
    );
  }

  if (variant === "dashboard") {
    return (
      <div className="space-y-6" aria-busy="true" aria-label="Loading dashboard">
        <header className="flex items-end justify-between gap-4">
          <div className="space-y-2">
            <Skeleton className="h-4 w-36" />
            <Skeleton className="h-8 w-64 max-w-full" />
            <Skeleton className="h-4 w-96 max-w-full" />
          </div>
          <Skeleton className="h-10 w-24 rounded-lg" />
        </header>
        <section className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
          <SkeletonGrid count={4} className="h-28 w-full rounded-2xl" />
        </section>
        <section className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
          <SkeletonGrid count={4} className="h-28 w-full rounded-2xl" />
        </section>
        <section className="grid gap-6 lg:grid-cols-[minmax(0,1.6fr)_minmax(260px,1fr)]">
          <Skeleton className="h-80 w-full rounded-2xl" />
          <Skeleton className="h-80 w-full rounded-2xl" />
        </section>
      </div>
    );
  }

  if (variant === "analytics") {
    return (
      <div
        className="mx-auto w-full max-w-[1400px] space-y-6 px-3 sm:px-4 md:px-6 lg:px-8"
        aria-busy="true"
        aria-label="Loading reports"
      >
        <header className="flex items-end justify-between gap-4">
          <div className="space-y-2">
            <Skeleton className="h-8 w-64 max-w-full" />
            <Skeleton className="h-4 w-96 max-w-full" />
          </div>
          <Skeleton className="h-10 w-24 rounded-lg" />
        </header>
        <section className="grid gap-3 sm:grid-cols-3">
          <SkeletonGrid count={3} className="h-28 w-full rounded-xl" />
        </section>
        <section className="overflow-hidden rounded-xl border border-border bg-card">
          <div className="flex gap-2 border-b border-border p-3">
            <SkeletonGrid count={3} className="h-9 w-36 rounded-lg" />
          </div>
          <TableRows rows={rows} columns={columns} />
        </section>
      </div>
    );
  }

  if (variant === "catalog") {
    return (
      <div
        className="mx-auto w-full max-w-[1400px] space-y-6 px-3 sm:px-4 md:px-6 lg:px-8"
        aria-busy="true"
        aria-label="Loading course catalog"
      >
        <header className="space-y-2">
          <Skeleton className="h-8 w-64" />
          <Skeleton className="h-4 w-96 max-w-full" />
        </header>
        <section className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
          {[0, 1, 2, 3, 4, 5].map((item) => (
            <article key={item} className="overflow-hidden rounded-xl border border-border bg-card">
              <Skeleton className="aspect-video w-full rounded-none" />
              <div className="space-y-3 p-4">
                <Skeleton className="h-5 w-3/4" />
                <Skeleton className="h-4 w-full" />
                <Skeleton className="h-9 w-28 rounded-lg" />
              </div>
            </article>
          ))}
        </section>
      </div>
    );
  }

  if (variant === "builder") {
    return (
      <div
        className="mx-auto w-full max-w-[1200px] space-y-5 px-3 pb-24 sm:px-4 lg:px-8"
        aria-busy="true"
        aria-label="Loading course builder"
      >
        <Skeleton className="h-5 w-32" />
        <div className="flex gap-2 overflow-hidden rounded-xl border border-border bg-card p-2">
          {[0, 1, 2, 3, 4].map((item) => (
            <Skeleton key={item} className="h-10 w-32 shrink-0 rounded-lg" />
          ))}
        </div>
        <section className="grid gap-4 rounded-xl border border-border bg-card p-4 sm:grid-cols-2 sm:p-7">
          {[0, 1, 2, 3, 4, 5].map((item) => (
            <div key={item} className="space-y-2">
              <Skeleton className="h-4 w-28" />
              <Skeleton className="h-11 w-full rounded-lg" />
            </div>
          ))}
        </section>
      </div>
    );
  }

  if (variant === "form") {
    return (
      <div
        className="mx-auto w-full max-w-[1000px] space-y-6 px-3 sm:px-4 md:px-6 lg:px-8"
        aria-busy="true"
        aria-label="Loading settings"
      >
        <header className="space-y-2">
          <Skeleton className="h-8 w-56" />
          <Skeleton className="h-4 w-80 max-w-full" />
        </header>
        <div className="grid gap-5 lg:grid-cols-[1.4fr_1fr]">
          <section className="space-y-4 rounded-xl border border-border bg-card p-5">
            {[0, 1, 2, 3, 4].map((item) => (
              <Skeleton key={item} className="h-11 w-full rounded-lg" />
            ))}
          </section>
          <section className="space-y-4 rounded-xl border border-border bg-card p-5">
            {[0, 1, 2].map((item) => (
              <Skeleton key={item} className="h-16 w-full rounded-lg" />
            ))}
          </section>
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-6 p-4 sm:p-6" aria-busy="true" aria-label="Loading content">
      <header className="flex items-end justify-between gap-4">
        <div className="space-y-2">
          <Skeleton className="h-8 w-64 max-w-full" />
          <Skeleton className="h-4 w-96 max-w-full" />
        </div>
        <Skeleton className="h-10 w-28 rounded-lg" />
      </header>
      {summaryCards > 0 && (
        <section className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
          <SkeletonGrid count={summaryCards} className="h-24 w-full rounded-xl" />
        </section>
      )}
      {filters && (
        <section className="flex flex-col gap-3 rounded-xl border border-border bg-card p-4 sm:flex-row">
          <Skeleton className="h-10 flex-1 rounded-lg" />
          <Skeleton className="h-10 w-full rounded-lg sm:w-40" />
        </section>
      )}
      <TableRows rows={rows} columns={columns} />
    </div>
  );
}
