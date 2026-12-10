import { createFileRoute, Link } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import {
  StudyInterface,
  type CourseStudyPageData,
} from "../../../student/src/components/course-study-interface";
import { StudentCourseStudySkeleton } from "../../../student/src/components/course-page-skeletons";
import { adminStudyPageApi, getAdminStudyPageData } from "@/lib/admin-learning";

export const Route = createFileRoute("/admin/learning/$slug")({
  component: AdminCourseLearning,
});

function AdminCourseLearning() {
  const { slug } = Route.useParams();
  const [pageData, setPageData] = useState<CourseStudyPageData | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let active = true;
    setLoading(true);
    setError(null);
    setPageData(null);
    getAdminStudyPageData(slug)
      .then((data) => {
        if (active) setPageData(data);
      })
      .catch((cause: unknown) => {
        if (active) {
          setError(cause instanceof Error ? cause.message : "Could not load this course.");
        }
      })
      .finally(() => {
        if (active) setLoading(false);
      });

    return () => {
      active = false;
    };
  }, [slug]);

  if (loading) return <StudentCourseStudySkeleton />;
  if (error || !pageData) {
    return (
      <div className="mx-auto w-full max-w-[1200px] space-y-4 px-1 py-10 sm:px-2">
        <p
          role="alert"
          className="rounded-lg border border-amber-200 bg-amber-50 p-4 text-sm text-amber-900"
        >
          {error ?? "This course could not be loaded."}
        </p>
        <Link to="/admin/learning" className="text-sm font-semibold text-primary hover:underline">
          Return to My Learning
        </Link>
      </div>
    );
  }

  return (
    <StudyInterface
      loaderData={pageData}
      api={adminStudyPageApi}
      assignmentLinks={{ primary: null, compact: null }}
    />
  );
}
