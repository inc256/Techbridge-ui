import { useRouterState } from "@tanstack/react-router";
import { Skeleton } from "./skeleton";
import { StudentCourseDetailsSkeleton } from "../../../../student/src/components/course-page-skeletons";
import { StudentPageSkeleton } from "../../../../student/src/components/student-page-skeleton";
import { TutorLearningSkeleton } from "../tutor-learning-skeleton";
import { TutorDashboardSkeleton, TutorPageSkeleton } from "../tutor-page-skeleton";

export function PageSkeleton() {
  const pathname = useRouterState({ select: (state) => state.location.pathname }).replace(
    /\/+$/,
    "",
  );

  if (pathname === "/tutor" || pathname === "/tutor/dashboard") {
    return <TutorDashboardSkeleton />;
  }
  if (pathname === "/tutor/builder") return <TutorPageSkeleton variant="builder" />;
  if (pathname === "/tutor/courses") return <TutorPageSkeleton variant="courses" />;
  if (pathname === "/tutor/analytics") return <TutorPageSkeleton variant="analytics" />;
  if (pathname === "/tutor/students") return <TutorPageSkeleton variant="students" />;
  if (pathname === "/tutor/certificates") {
    return <TutorPageSkeleton variant="certificates" />;
  }
  if (pathname === "/tutor/payouts") return <TutorPageSkeleton variant="payouts" />;
  if (pathname === "/tutor/learning" || pathname === "/tutor/learning/catalog") {
    return <TutorLearningSkeleton variant="catalog" />;
  }
  if (/^\/tutor\/learning\/course\/[^/]+$/.test(pathname)) {
    return <StudentCourseDetailsSkeleton />;
  }
  if (/^\/tutor\/learning\/[^/]+$/.test(pathname)) {
    return <TutorLearningSkeleton variant="study" />;
  }
  if (pathname.startsWith("/tutor/forum/")) {
    return <StudentPageSkeleton variant="chat" />;
  }
  if (pathname === "/tutor/forum") return <StudentPageSkeleton variant="forum" />;
  if (pathname === "/tutor/settings") return <StudentPageSkeleton variant="profile" />;
  if (pathname === "/tutor/assignments") {
    return <TutorPageSkeleton variant="assignments" />;
  }
  if (pathname === "/tutor/quizzes") {
    return <TutorPageSkeleton variant="quizzes" />;
  }
  if (pathname === "/tutor/messages") {
    return <TutorPageSkeleton variant="messages" />;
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
