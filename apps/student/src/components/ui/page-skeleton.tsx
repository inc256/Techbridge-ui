import { useRouterState } from "@tanstack/react-router";
import { Skeleton } from "./skeleton";
import { StudentCourseDetailsSkeleton, StudentCourseStudySkeleton } from "../course-page-skeletons";
import { StudentCoursesSkeleton } from "../student-courses-skeleton";
import { StudentDashboardSkeleton } from "../student-dashboard-skeleton";
import { StudentPageSkeleton } from "../student-page-skeleton";

export function PageSkeleton() {
  const pathname = useRouterState({ select: (state) => state.location.pathname }).replace(
    /\/+$/,
    "",
  );

  if (pathname === "/student" || pathname === "/student/dashboard") {
    return <StudentDashboardSkeleton />;
  }
  if (pathname === "/student/explore") return <StudentCoursesSkeleton />;
  if (/^\/student\/tutor\/[^/]+$/.test(pathname)) {
    return <StudentPageSkeleton variant="tutor-profile" />;
  }
  if (/^\/student\/path\/[^/]+$/.test(pathname)) {
    return <StudentPageSkeleton variant="path-detail" />;
  }
  if (/^\/student\/course\/[^/]+$/.test(pathname)) return <StudentCourseDetailsSkeleton />;
  if (/^\/student\/study\/[^/]+$/.test(pathname)) return <StudentCourseStudySkeleton />;
  if (pathname.startsWith("/student/forum/")) {
    return <StudentPageSkeleton variant="chat" />;
  }
  if (pathname === "/student/forum") return <StudentPageSkeleton variant="forum" />;
  if (pathname === "/student/settings" || pathname === "/student/profile") {
    return <StudentPageSkeleton variant="profile" />;
  }
  if (pathname === "/student/assignments") {
    return <StudentPageSkeleton variant="assignments" />;
  }
  if (pathname === "/student/achievements") {
    return <StudentPageSkeleton variant="achievements" />;
  }
  if (pathname === "/student/opportunities") {
    return <StudentPageSkeleton variant="opportunities" />;
  }
  if (pathname === "/student/paths") return <StudentPageSkeleton variant="paths" />;
  if (pathname === "/student/my-learning") {
    return <StudentPageSkeleton variant="learning" />;
  }
  if (pathname === "/student/blog") return <StudentPageSkeleton variant="articles" />;
  if (pathname === "/student/study") {
    return <StudentPageSkeleton variant="course-picker" />;
  }
  if (pathname === "/student/bookmarks") {
    return <StudentPageSkeleton variant="bookmarks" />;
  }
  if (pathname === "/student/certificates") {
    return <StudentPageSkeleton variant="certificates" />;
  }
  if (pathname === "/student/payments") {
    return <StudentPageSkeleton variant="payments" />;
  }

  return (
    <div className="space-y-6 p-4 sm:p-6" aria-busy="true" aria-label="Loading content">
      <header className="space-y-2">
        <Skeleton className="h-8 w-64 max-w-full" />
        <Skeleton className="h-4 w-96 max-w-full" />
      </header>
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
        {[0, 1, 2, 3, 4, 5].map((index) => (
          <div key={index} className="overflow-hidden rounded-xl border border-border bg-card">
            <Skeleton className="h-36 w-full rounded-none" />
            <div className="space-y-3 p-4">
              <Skeleton className="h-5 w-3/4" />
              <Skeleton className="h-4 w-full" />
              <Skeleton className="h-9 w-28 rounded-lg" />
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
