import { createFileRoute, Link } from "@tanstack/react-router";
import { ChevronRight } from "lucide-react";
import { useEffect, useState } from "react";
import {
  StudyInterface,
  type CourseStudyPageApi,
  type CourseStudyPageCourse,
  type CourseStudyPageData,
} from "../../../student/src/components/course-study-interface";
import type { Quiz } from "../../../student/src/lib/api";
import { StudentCourseStudySkeleton } from "../../../student/src/components/course-page-skeletons";
import {
  completeTutorLearnerLesson,
  getCourses,
  getCourseModules,
  getTutorCourseRating,
  getTutorLearningEnrollments,
  getTutorLearningQuiz,
  getTutorLessonComments,
  getTutorLessonProgress,
  getTutorLessonQuizzes,
  getTutorModuleResourceUrl,
  submitTutorCourseRating,
  submitTutorLearningQuiz,
  postTutorLessonComment,
  type ApiCourse,
  type TutorLearningEnrollment,
} from "@/lib/api";
import { useAuth } from "@/lib/auth";

type TutorStudyLesson = {
  id: string;
  title: string;
  type: string;
  contentUrl?: string;
  content_url?: string;
  notesText?: string;
  comments_enabled?: boolean;
  description?: string;
  duration?: string | number;
  resources?: unknown[];
  completed?: boolean;
};

type TutorStudyModule = {
  id: string;
  title: string;
  description?: string;
  lessons: TutorStudyLesson[];
};

type LoadedTutorStudy = {
  pageData: CourseStudyPageData;
};

function asRecord(value: unknown): Record<string, unknown> | null {
  return typeof value === "object" && value !== null && !Array.isArray(value)
    ? (value as Record<string, unknown>)
    : null;
}

function readText(value: unknown): string | undefined {
  return typeof value === "string" && value.trim() ? value.trim() : undefined;
}

function toCourseStudyCourse(course: ApiCourse): CourseStudyPageCourse {
  const raw = course.raw;
  return {
    ...course,
    level: (["General", "Beginner", "Intermediate", "Advanced"] as const).find(
      (level) => level === course.level,
    ),
    instructorTitle: course.instructorTitle ?? "Course instructor",
    language: readText(raw.language),
    instructorBio:
      readText(raw.instructor_bio) ??
      readText(raw.instructor_description) ??
      readText(raw.instructorBio),
    instructorAvatar:
      readText(raw.instructor_avatar) ??
      readText(raw.instructor_avatar_url) ??
      readText(raw.profile_picture),
    learningOutcomes:
      course.outcomes ??
      (Array.isArray(raw.learning_outcomes)
        ? raw.learning_outcomes.filter((item): item is string => typeof item === "string")
        : undefined),
    requirements: course.requirements,
    subtitles: Number(raw.subtitles ?? 0) || undefined,
    introVideoUrl:
      readText(raw.intro_video_url) ?? readText(raw.video_url) ?? readText(raw.youtube_url),
    raw,
  };
}

async function signLessonResource(moduleId: string, value: unknown): Promise<string> {
  if (typeof value !== "string" || !value.trim()) return "";
  const path = value.trim();
  return /^https?:\/\//i.test(path) ? path : getTutorModuleResourceUrl(moduleId, path);
}

async function signLessonResources(resources: unknown[] | undefined, moduleId: string) {
  if (!resources) return [];
  return Promise.all(
    resources.map(async (resource) => {
      if (typeof resource === "string") {
        return signLessonResource(moduleId, resource);
      }
      const record = asRecord(resource);
      if (!record) return resource;
      const path = record.url ?? record.path;
      if (typeof path !== "string") return resource;
      return { ...record, url: await signLessonResource(moduleId, path) };
    }),
  );
}

async function loadTutorStudyModules(
  modules: TutorStudyModule[],
  completedLessonIds: Set<string>,
): Promise<CourseStudyPageData["modules"]> {
  return Promise.all(
    modules.map(async (module) => ({
      ...module,
      lessons: await Promise.all(
        module.lessons.map(async (lesson) => {
          const type = lesson.type.toLowerCase();
          const mediaUrl = await signLessonResource(
            module.id,
            lesson.contentUrl ?? lesson.content_url,
          );
          const documentType = type === "pdf" || type === "ppt";
          return {
            ...lesson,
            type: documentType ? "document" : lesson.type,
            content: lesson.description ?? lesson.notesText ?? "",
            content_url: mediaUrl,
            video_url: type === "video" ? mediaUrl : "",
            video_url_resolved: type === "video" ? mediaUrl : "",
            audio_file: type === "audio" ? mediaUrl : "",
            audio_url: type === "audio" ? mediaUrl : "",
            pdf_file: type === "pdf" ? mediaUrl : "",
            ppt_file: type === "ppt" ? mediaUrl : "",
            notes: { text: lesson.notesText ?? "" },
            resources: await signLessonResources(lesson.resources, module.id),
            completed: lesson.completed || completedLessonIds.has(lesson.id),
          };
        }),
      ),
    })),
  );
}

async function loadTutorQuiz(quizId: string): Promise<Quiz> {
  const quiz = await getTutorLearningQuiz(quizId);
  return {
    id: quiz.id,
    title: quiz.title || "Course quiz",
    description: quiz.objectives,
    durationMinutes: quiz.durationMinutes,
    attemptSessionId: quiz.attemptSessionId,
    startedAt: quiz.startedAt,
    questions: quiz.questions.map((question) => ({
      id: question.id,
      prompt: question.question,
      type: "multiple_choice",
      choices: question.answers.map((answer, index) => ({
        id: `${question.id}-${index}`,
        label: answer,
        value: answer,
      })),
    })),
  };
}

const tutorStudyPageApi: CourseStudyPageApi = {
  getCourseRating: getTutorCourseRating,
  submitCourseRating: submitTutorCourseRating,
  getLessonComments: getTutorLessonComments,
  postLessonComment: postTutorLessonComment,
  getQuizzesForLesson: async (lessonId) =>
    (await getTutorLessonQuizzes(lessonId)).map((quiz) => ({
      id: quiz.id,
      title: quiz.title || "Course quiz",
      description: quiz.objectives,
      durationMinutes: quiz.durationMinutes,
      questions: [],
    })),
  getQuiz: async (quizId) => loadTutorQuiz(quizId),
  markLessonComplete: completeTutorLearnerLesson,
  submitQuizAnswers: (quizId, answers, attemptSessionId) =>
    submitTutorLearningQuiz(quizId, answers, attemptSessionId),
};

export const Route = createFileRoute("/tutor/learning/$slug")({
  component: TutorCourseLearning,
});

function TutorCourseLearning() {
  const { slug } = Route.useParams();
  const { user, isLoading: authLoading } = useAuth();
  const [loaded, setLoaded] = useState<LoadedTutorStudy | null>(null);
  const [course, setCourse] = useState<CourseStudyPageCourse | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let active = true;
    if (authLoading) {
      return () => {
        active = false;
      };
    }
    if (!user?.id) {
      setLoading(false);
      setError("Sign in to access your learning courses.");
      return () => {
        active = false;
      };
    }

    setLoading(true);
    setError(null);
    setLoaded(null);
    Promise.all([getCourses(), getTutorLearningEnrollments()])
      .then(async ([courses, enrollments]) => {
        const selectedCourse = courses.find((item) => item.slug === slug);
        if (!selectedCourse) {
          throw new Error("This course is not currently published or available.");
        }
        const selectedEnrollment = enrollments.find((item) => item.courseId === selectedCourse.id);
        if (!selectedEnrollment || selectedEnrollment.status.toLowerCase() === "expired") {
          if (active) setCourse(toCourseStudyCourse(selectedCourse));
          throw new Error("An active enrollment is required. Enroll from the course details page.");
        }

        const [modules, lessonProgress, ratingSummary] = await Promise.all([
          getCourseModules(selectedCourse.id),
          getTutorLessonProgress(),
          getTutorCourseRating(selectedCourse.id),
        ]);
        if (!active) return;
        const completedIds = new Set(lessonProgress);
        const studyModules = await loadTutorStudyModules(modules, completedIds);
        if (!active) return;
        const lessons = studyModules.flatMap((module) => module.lessons);
        const completedCount = lessons.filter((lesson) => lesson.completed).length;
        const courseForStudy = toCourseStudyCourse(selectedCourse);
        setCourse(courseForStudy);
        setLoaded({
          pageData: {
            course: courseForStudy,
            modules: studyModules,
            enrollmentProgress: lessons.length
              ? Math.round((completedCount / lessons.length) * 100)
              : 0,
            ratingSummary,
          },
        });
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
  }, [authLoading, slug, user?.id]);

  if (loading) return <StudentCourseStudySkeleton />;
  if (error || !loaded) {
    return (
      <div className="mx-auto w-full max-w-[1200px] space-y-4 px-1 py-10 sm:px-2">
        <p
          role="alert"
          className="rounded-lg border border-amber-200 bg-amber-50 p-4 text-sm text-amber-900"
        >
          {error ?? "This course could not be loaded."}
        </p>
        <Link
          to={course ? "/tutor/learning/course/$slug" : "/tutor/learning"}
          params={course ? { slug: course.slug } : undefined}
          className="text-sm font-semibold text-primary hover:underline"
        >
          {course ? "View course details" : "Return to My Learning"}
        </Link>
      </div>
    );
  }

  return (
    <StudyInterface
      loaderData={loaded.pageData}
      api={tutorStudyPageApi}
      assignmentLinks={{
        primary: (
          <Link
            to="/tutor/assignments"
            className="inline-flex items-center gap-2 rounded-xl bg-primary px-4 py-2.5 text-sm font-semibold text-primary-foreground transition-colors hover:bg-primary/90"
          >
            Submit assignment <ChevronRight className="h-4 w-4" />
          </Link>
        ),
        compact: (
          <Link
            to="/tutor/assignments"
            className="mt-5 inline-flex items-center gap-2 rounded-lg bg-primary px-4 py-2.5 text-sm font-semibold text-primary-foreground hover:bg-primary/90"
          >
            Submit assignment <ChevronRight className="h-4 w-4" />
          </Link>
        ),
      }}
    />
  );
}
