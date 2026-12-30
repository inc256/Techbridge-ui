import { useRouterState } from "@tanstack/react-router";
import { Skeleton } from "./skeleton";
import {
  StudentCourseDetailsSkeleton,
  StudentCourseStudySkeleton,
} from "../../../../student/src/components/course-page-skeletons";

type PageSkeletonVariant =
  | "dashboard"
  | "analytics"
  | "commission"
  | "table"
  | "rows"
  | "catalog"
  | "builder"
  | "form"
  | "management"
  | "assignments"
  | "cards"
  | "tiles"
  | "course-detail"
  | "course-study";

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
  const pathname = useRouterState({ select: (state) => state.location.pathname }).replace(
    /\/+$/,
    "",
  );
  const routeVariant: PageSkeletonVariant =
    pathname === "/admin" || pathname === "/admin/dashboard"
      ? "dashboard"
      : pathname === "/admin/reports"
        ? "analytics"
        : pathname === "/admin/learning" || pathname === "/admin/learning/index"
          ? "catalog"
          : pathname === "/admin/course-builder"
            ? "builder"
            : pathname === "/admin/settings"
              ? "form"
              : pathname === "/admin/payments"
                ? "commission"
              : /^\/admin\/learning\/course\/[^/]+$/.test(pathname)
                ? "course-detail"
                : /^\/admin\/learning\/[^/]+$/.test(pathname)
                  ? "course-study"
                  : pathname === "/admin/cms" || pathname === "/admin/content"
                    ? "tiles"
                    : pathname === "/admin/jobs"
                      ? "cards"
                      : pathname === "/admin/courses" ||
                          pathname === "/admin/blog" ||
                          pathname === "/admin/enrollments"
                        ? "management"
                        : pathname === "/admin/assignments"
                          ? "assignments"
                          : "table";
  const variant = props.variant ?? routeVariant;
  const rows = props.rows ?? 5;
  const columns =
    props.columns ??
    (pathname === "/admin/enrollments" ? 7 : pathname === "/admin/auditlogs" ? 6 : 5);
  const summaryCards =
    props.summaryCards ??
    (variant === "management" ? (pathname === "/admin/enrollments" ? 3 : 4) : 0);
  const filters = props.filters ?? true;

  if (variant === "course-detail") return <StudentCourseDetailsSkeleton />;
  if (variant === "course-study") return <StudentCourseStudySkeleton />;

  if (variant === "commission") {
    return (
      <div
        className="mx-auto w-full max-w-4xl space-y-6 p-4 sm:p-6"
        aria-busy="true"
        aria-label="Loading payment settings"
      >
        <header className="flex items-start gap-4 rounded-2xl border border-border bg-card p-5 sm:p-7">
          <Skeleton className="h-12 w-12 shrink-0 rounded-xl" />
          <div className="min-w-0 flex-1 space-y-2">
            <Skeleton className="h-7 w-56 max-w-full" />
            <Skeleton className="h-4 w-full max-w-2xl" />
            <Skeleton className="h-4 w-[82%] max-w-xl" />
          </div>
        </header>
        <section className="space-y-5 rounded-2xl border border-border bg-card p-5 sm:p-7">
          <Skeleton className="h-6 w-48" />
          <Skeleton className="h-4 w-full max-w-3xl" />
          <Skeleton className="h-4 w-[88%] max-w-2xl" />
          <div className="max-w-md space-y-3 pt-2">
            <Skeleton className="h-4 w-44" />
            <Skeleton className="h-11 w-36 rounded-xl" />
            <Skeleton className="h-3 w-56 max-w-full" />
            <Skeleton className="h-10 w-40 rounded-xl" />
          </div>
        </section>
      </div>
    );
  }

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

  if (variant === "management") {
    return (
      <div
        className="mx-auto w-full max-w-[1400px] space-y-6 px-3 sm:px-4 md:px-6 lg:px-8"
        aria-busy="true"
        aria-label="Loading management page"
      >
        <header className="flex items-end justify-between gap-4">
          <div className="space-y-2">
            <Skeleton className="h-8 w-64 max-w-full" />
            <Skeleton className="h-4 w-96 max-w-full" />
          </div>
          <Skeleton className="h-10 w-32 rounded-lg" />
        </header>
        <section className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
          <SkeletonGrid count={summaryCards} className="h-24 w-full rounded-xl" />
        </section>
        <section className="flex flex-col gap-3 rounded-xl border border-border bg-card p-4 sm:flex-row">
          <Skeleton className="h-10 flex-1 rounded-lg" />
          <Skeleton className="h-10 w-full rounded-lg sm:w-40" />
          <Skeleton className="h-10 w-full rounded-lg sm:w-32" />
        </section>
        <TableRows rows={rows} columns={columns} />
      </div>
    );
  }

  if (variant === "assignments") {
    return (
      <div
        className="mx-auto w-full max-w-[1400px] space-y-6 px-3 sm:px-4 md:px-6 lg:px-8"
        aria-busy="true"
        aria-label="Loading assignments"
      >
        <header className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
          <div className="space-y-2">
            <Skeleton className="h-8 w-48" />
            <Skeleton className="h-4 w-96 max-w-full" />
          </div>
          <div className="flex gap-2">
            <Skeleton className="h-10 w-24 rounded-lg" />
            <Skeleton className="h-10 w-36 rounded-lg" />
          </div>
        </header>
        <section className="grid gap-3 sm:grid-cols-3">
          <SkeletonGrid count={3} className="h-24 w-full rounded-xl" />
        </section>
        <section className="flex flex-col gap-3 rounded-xl border border-border bg-card p-4 sm:flex-row">
          <Skeleton className="h-10 flex-1 rounded-lg" />
          <Skeleton className="h-10 w-full rounded-lg sm:w-40" />
          <Skeleton className="h-10 w-full rounded-lg sm:w-32" />
        </section>
        <section className="space-y-3">
          {Array.from({ length: rows }, (_, item) => (
            <article
              key={item}
              className="flex items-center justify-between gap-4 rounded-xl border border-border bg-card p-4 sm:p-5"
            >
              <div className="min-w-0 flex-1 space-y-2">
                <Skeleton className="h-5 w-56 max-w-full" />
                <Skeleton className="h-4 w-40 max-w-full" />
              </div>
              <Skeleton className="h-8 w-24 shrink-0 rounded-lg" />
            </article>
          ))}
        </section>
      </div>
    );
  }

  if (variant === "cards") {
    return (
      <div
        className="mx-auto w-full max-w-[1400px] space-y-6 px-3 sm:px-4 md:px-6 lg:px-8"
        aria-busy="true"
        aria-label="Loading opportunities"
      >
        <header className="flex items-end justify-between gap-4">
          <div className="space-y-2">
            <Skeleton className="h-8 w-64 max-w-full" />
            <Skeleton className="h-4 w-96 max-w-full" />
          </div>
          <Skeleton className="h-10 w-32 rounded-lg" />
        </header>
        <section className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
          <SkeletonGrid count={4} className="h-24 w-full rounded-xl" />
        </section>
        <section className="flex flex-col gap-3 rounded-xl border border-border bg-card p-4 sm:flex-row">
          <Skeleton className="h-10 flex-1 rounded-lg" />
          <Skeleton className="h-9 w-20 rounded-full" />
          <Skeleton className="h-9 w-20 rounded-full" />
          <Skeleton className="h-9 w-20 rounded-full" />
        </section>
        <section className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
          {[0, 1, 2, 3, 4, 5].map((item) => (
            <article key={item} className="space-y-4 rounded-xl border border-border bg-card p-5">
              <div className="flex items-start justify-between gap-4">
                <div className="flex-1 space-y-2">
                  <Skeleton className="h-3 w-24" />
                  <Skeleton className="h-5 w-3/4" />
                  <Skeleton className="h-4 w-1/2" />
                </div>
                <Skeleton className="h-10 w-10 shrink-0 rounded-lg" />
              </div>
              <div className="space-y-2">
                <Skeleton className="h-4 w-full" />
                <Skeleton className="h-4 w-5/6" />
                <Skeleton className="h-4 w-2/3" />
              </div>
              <div className="flex items-center justify-between border-t border-border pt-3">
                <Skeleton className="h-3 w-28" />
                <Skeleton className="h-9 w-24 rounded-lg" />
              </div>
            </article>
          ))}
        </section>
      </div>
    );
  }

  if (variant === "tiles") {
    return (
      <div
        className="mx-auto w-full max-w-[1200px] space-y-7 px-3 sm:px-4 md:px-6 lg:px-8"
        aria-busy="true"
        aria-label="Loading content management"
      >
        <header className="space-y-2">
          <Skeleton className="h-8 w-64 max-w-full" />
          <Skeleton className="h-4 w-96 max-w-full" />
        </header>
        {Array.from({ length: pathname === "/admin/cms" ? 2 : 1 }, (_, section) => (
          <section key={section} className="space-y-4">
            <Skeleton className="h-5 w-40" />
            <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
              {Array.from({ length: pathname === "/admin/cms" ? 3 : 2 }, (_, tile) => (
                <article
                  key={tile}
                  className="space-y-4 rounded-xl border border-border bg-card p-5"
                >
                  <Skeleton className="h-10 w-10 rounded-lg" />
                  <Skeleton className="h-5 w-2/3" />
                  <Skeleton className="h-4 w-full" />
                  <Skeleton className="h-4 w-4/5" />
                </article>
              ))}
            </div>
          </section>
        ))}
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
