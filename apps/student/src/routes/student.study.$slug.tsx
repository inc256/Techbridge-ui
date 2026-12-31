import { createFileRoute, Link, notFound } from "@tanstack/react-router";
import { ChevronRight } from "lucide-react";
import {
  getCourse,
  getCourseRating,
  getCourseModules,
  getAssignmentSubmissions,
  getLessonProgress,
  getLessonComments,
  getModuleAssignments,
  getQuiz,
  getQuizzesForLesson,
  markLessonComplete,
  postLessonComment,
  submitCourseRating,
  submitQuizAnswers,
  type Course,
  type CourseRatingSummary,
  type Quiz,
} from "../lib/api";
import {
  StudyInterface,
  type CourseStudyPageApi,
  type CourseStudyPageCourse,
  type CourseStudyPageData,
} from "../components/course-study-interface";
import { StudentCourseStudySkeleton } from "../components/course-page-skeletons";

export const Route = createFileRoute("/student/study/$slug")({
  pendingComponent: StudentCourseStudySkeleton,
  loader: async ({ params }) => {
    let course: Course;
    try {
      course = await getCourse(params.slug);
    } catch (error) {
      if (
        typeof error === "object" &&
        error !== null &&
        "status" in error &&
        error.status === 404
      ) {
        throw notFound();
      }
      throw error;
    }
    const [modules, progressRecords, ratingSummary] = await Promise.all([
      getCourseModules(course.id),
      getLessonProgress(),
      getCourseRating(course.id),
    ]);
    const completedLessonIds = new Set(
      progressRecords
        .filter((record: any) => Boolean(record.completed_at ?? record.completed))
        .map((record: any) => String(record.lesson_id ?? record.lesson?.id ?? "")),
    );
    const loadedModules = modules.map((module: any) => ({
      ...module,
      lessons: module.lessons.map((lesson: any) => ({
        ...lesson,
        completed: lesson.completed || completedLessonIds.has(String(lesson.id)),
      })),
    }));
    return { course, modules: loadedModules, enrollmentProgress: 0, ratingSummary };
  },
  component: StudentStudyRoute,
});

const studentStudyPageApi: CourseStudyPageApi = {
  getCourseRating,
  submitCourseRating,
  getQuizzesForLesson,
  getQuiz,
  markLessonComplete,
  getLessonProgress,
  getLessonComments,
  postLessonComment,
  submitQuizAnswers,
  getModuleAssignments,
  getAssignmentSubmissions,
};

function StudentStudyRoute() {
  const loaderData = Route.useLoaderData();
  return (
    <StudyInterface
      loaderData={loaderData}
      api={studentStudyPageApi}
      assignmentLinks={{
        primary: (
          <Link
            to="/student/assignments"
            className="inline-flex items-center gap-2 rounded-xl bg-primary px-4 py-2.5 text-sm font-semibold text-primary-foreground transition-colors hover:bg-primary/90"
          >
            Retake / Submit assignment <ChevronRight className="h-4 w-4" />
          </Link>
        ),
        compact: (
          <Link
            to="/student/assignments"
            className="mt-5 inline-flex items-center gap-2 rounded-lg bg-primary px-4 py-2.5 text-sm font-semibold text-primary-foreground hover:bg-primary/90"
          >
            Retake / Submit assignment <ChevronRight className="h-4 w-4" />
          </Link>
        ),
      }}
    />
  );
}
