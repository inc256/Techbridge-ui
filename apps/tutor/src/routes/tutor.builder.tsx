import { createFileRoute, useNavigate } from "@tanstack/react-router";
import { CourseBuilder, type CourseBuilderApi } from "../components/course-builder";
import { TutorPageSkeleton } from "../components/tutor-page-skeleton";
import {
  createCourse,
  createTutorLesson,
  createTutorModule,
  deleteTutorLesson,
  deleteTutorModule,
  getCourse,
  getCourseCategories,
  getCourseModules,
  getCourseReviewHistory,
  patchCourse,
  resolveTutorMedia,
  uploadCourseLessonFile,
  uploadCourseThumbnail,
  uploadPptPresentation,
  updateTutorLesson,
  updateTutorModule,
} from "../lib/api";

const tutorCourseBuilderApi: CourseBuilderApi = {
  createCourse,
  createTutorLesson,
  createTutorModule,
  deleteTutorLesson,
  deleteTutorModule,
  getCourse,
  getCourseCategories,
  getCourseModules,
  getCourseReviewHistory,
  patchCourse,
  resolveTutorMedia,
  uploadCourseLessonFile,
  uploadCourseThumbnail,
  uploadPptPresentation,
  updateTutorLesson,
  updateTutorModule,
};

export const Route = createFileRoute("/tutor/builder")({
  validateSearch: (search: Record<string, unknown>) => ({
    courseId: typeof search.courseId === "string" ? search.courseId : undefined,
  }),
  component: Builder,
  pendingComponent: () => <TutorPageSkeleton variant="builder" />,
});

function Builder() {
  const { courseId } = Route.useSearch();
  const navigate = useNavigate();
  return (
    <CourseBuilder
      courseId={courseId}
      api={tutorCourseBuilderApi}
      onComplete={() => void navigate({ to: "/tutor/courses" })}
    />
  );
}
