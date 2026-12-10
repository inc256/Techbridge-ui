import { createFileRoute, Link } from "@tanstack/react-router";
import { PlayCircle } from "lucide-react";
import { useEffect, useState } from "react";
import {
  CourseDetailsView,
  type CourseDetailsViewApi,
  type CourseDetailsViewCourse,
  type CourseDetailsViewModule,
} from "../../../student/src/components/course-details-view";
import { StudentCourseDetailsSkeleton } from "../../../student/src/components/course-page-skeletons";
import {
  enrollAsTutorLearner,
  getCourses,
  getCourseModules,
  getTutorCourseInstructor,
  getTutorCourseRating,
  getTutorLearningEnrollments,
  submitTutorCourseRating,
  type ApiCourse,
} from "@/lib/api";
import { useAuth } from "@/lib/auth";

type CourseDetailsData = {
  course: CourseDetailsViewCourse;
  modules: CourseDetailsViewModule[];
  curriculumError: string | null;
  instructor: Awaited<ReturnType<typeof getTutorCourseInstructor>> | null;
  instructorError: string | null;
  ratingSummary: Awaited<ReturnType<typeof getTutorCourseRating>> | null;
  ratingError: string | null;
};

const tutorCourseDetailsApi: CourseDetailsViewApi = {
  getCourseModules: async (courseId) => getCourseModules(courseId),
  getCourseInstructor: getTutorCourseInstructor,
  getCourseRating: getTutorCourseRating,
  submitCourseRating: submitTutorCourseRating,
  isEnrolled: async (courseId) =>
    (await getTutorLearningEnrollments()).some(
      (enrollment) =>
        enrollment.courseId === courseId && enrollment.status.toLowerCase() !== "expired",
    ),
  enroll: async (courseId) => {
    await enrollAsTutorLearner(courseId);
  },
};

function readText(value: unknown): string | undefined {
  return typeof value === "string" && value.trim() ? value.trim() : undefined;
}

function readStringList(value: unknown): string[] | undefined {
  return Array.isArray(value)
    ? value.filter((item): item is string => typeof item === "string")
    : undefined;
}

function toCourseDetailsCourse(course: ApiCourse): CourseDetailsViewCourse {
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
      course.outcomes ?? readStringList(raw.learning_outcomes) ?? readStringList(raw.outcomes),
    requirements: course.requirements ?? readStringList(raw.requirements),
    subtitles: Number(raw.subtitles ?? 0) || undefined,
    introVideoUrl:
      readText(raw.intro_video_url) ?? readText(raw.video_url) ?? readText(raw.youtube_url),
    raw,
  };
}

export const Route = createFileRoute("/tutor/learning/course/$slug")({
  component: TutorLearningCourseDetails,
});

function TutorLearningCourseDetails() {
  const { slug } = Route.useParams();
  const { user, isLoading: authLoading } = useAuth();
  const [data, setData] = useState<CourseDetailsData | null>(null);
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
      setError("Sign in to view tutor learning courses.");
      return () => {
        active = false;
      };
    }

    setLoading(true);
    setError(null);
    setData(null);
    Promise.all([getCourses(), getTutorLearningEnrollments()])
      .then(async ([courses]) => {
        const selectedCourse = courses.find((item) => item.slug === slug);
        if (!selectedCourse) {
          throw new Error("This course is not currently published or available.");
        }
        const [modulesResult, instructorResult, ratingResult] = await Promise.allSettled([
          getCourseModules(selectedCourse.id),
          getTutorCourseInstructor(selectedCourse.id),
          getTutorCourseRating(selectedCourse.id),
        ]);
        if (!active) return;
        const message = (cause: unknown, fallback: string) =>
          cause instanceof Error ? cause.message : fallback;
        setData({
          course: toCourseDetailsCourse(selectedCourse),
          modules: modulesResult.status === "fulfilled" ? modulesResult.value : [],
          curriculumError:
            modulesResult.status === "rejected"
              ? message(modulesResult.reason, "Could not load the course curriculum.")
              : null,
          instructor: instructorResult.status === "fulfilled" ? instructorResult.value : null,
          instructorError:
            instructorResult.status === "rejected"
              ? message(instructorResult.reason, "Could not load instructor details.")
              : null,
          ratingSummary: ratingResult.status === "fulfilled" ? ratingResult.value : null,
          ratingError:
            ratingResult.status === "rejected"
              ? message(ratingResult.reason, "Could not load course ratings.")
              : null,
        });
      })
      .catch((cause: unknown) => {
        if (active) {
          setError(cause instanceof Error ? cause.message : "Could not load course details.");
        }
      })
      .finally(() => {
        if (active) setLoading(false);
      });

    return () => {
      active = false;
    };
  }, [authLoading, slug, user?.id]);

  if (loading) return <StudentCourseDetailsSkeleton />;
  if (error || !data) {
    return (
      <div className="mx-auto w-full max-w-[1200px] space-y-4 px-1 py-10 sm:px-2">
        <p
          role="alert"
          className="rounded-lg border border-red-200 bg-red-50 p-4 text-sm text-red-700"
        >
          {error ?? "Could not load course details."}
        </p>
        <Link to="/tutor/learning" className="text-sm font-semibold text-primary hover:underline">
          Return to My Learning
        </Link>
      </div>
    );
  }

  return (
    <CourseDetailsView
      {...data}
      api={tutorCourseDetailsApi}
      backLink={
        <Link to="/tutor/learning" className="hover:text-foreground">
          My learning
        </Link>
      }
      studyLink={
        <Link
          to="/tutor/learning/$slug"
          params={{ slug: data.course.slug }}
          className="mt-5 flex w-full items-center justify-center gap-2 rounded-[14px] bg-primary px-4 py-3 text-sm font-semibold text-primary-foreground transition-colors hover:bg-primary/90"
        >
          <PlayCircle className="h-4 w-4" /> Continue studying
        </Link>
      }
    />
  );
}
