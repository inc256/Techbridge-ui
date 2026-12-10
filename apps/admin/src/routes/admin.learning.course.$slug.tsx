import { createFileRoute, Link, notFound } from "@tanstack/react-router";
import { CourseDetailsView } from "../../../student/src/components/course-details-view";
import { StudentCourseDetailsSkeleton } from "../../../student/src/components/course-page-skeletons";
import {
  adminCourseDetailsApi,
  getAdminCourseDetailsPageData,
  getAdminLearningHomeData,
} from "@/lib/admin-learning";

export const Route = createFileRoute("/admin/learning/course/$slug")({
  pendingComponent: StudentCourseDetailsSkeleton,
  loader: async ({ params }) => {
    const { courses } = await getAdminLearningHomeData();
    const course = courses.find((item) => item.slug === params.slug);
    if (!course) throw notFound();
    return getAdminCourseDetailsPageData(course);
  },
  component: AdminCourseDetails,
  notFoundComponent: () => (
    <div className="p-8">
      <p>Course not found.</p>
      <Link to="/admin/learning" className="mt-3 inline-block text-sm font-semibold text-primary">
        Return to My Learning
      </Link>
    </div>
  ),
});

function AdminCourseDetails() {
  const loaderData = Route.useLoaderData();
  return (
    <CourseDetailsView
      course={loaderData.course}
      modules={loaderData.modules}
      curriculumError={loaderData.curriculumError}
      instructor={loaderData.instructor}
      instructorError={loaderData.instructorError}
      ratingSummary={loaderData.ratingSummary}
      ratingError={loaderData.ratingError}
      api={adminCourseDetailsApi}
      backLink={
        <Link to="/admin/learning" className="hover:text-foreground">
          My Learning
        </Link>
      }
      studyLink={
        <Link
          to="/admin/learning/$slug"
          params={{ slug: loaderData.course.slug }}
          className="mt-5 flex w-full items-center justify-center gap-2 rounded-[14px] bg-primary px-4 py-3 text-sm font-semibold text-primary-foreground transition-colors hover:bg-primary/90"
        >
          Continue learning
        </Link>
      }
    />
  );
}
