import { createFileRoute, Link } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import { Play } from "lucide-react";
import {
  LearningDashboard,
  type LearningDashboardCourse,
} from "../../../student/src/components/learning-dashboard";
import { TutorLearningSkeleton } from "@/components/tutor-learning-skeleton";
import {
  enrollAsTutorLearner,
  getCourses,
  getCourseCategories,
  getTutorLearningEnrollments,
  getTutorLearningProgressByCourse,
  withdrawTutorFromCourse,
  type ApiCourse,
  type CourseCategory,
  type TutorLearningEnrollment,
} from "@/lib/api";
import { useAuth } from "@/lib/auth";

export const Route = createFileRoute("/tutor/learning/")({
  component: TutorLearning,
});

function getCourseInstructorId(course: ApiCourse) {
  const raw = course.raw;
  const instructor = raw.instructor ?? raw.tutor;
  const instructorId =
    raw.instructor_id ??
    raw.tutor_id ??
    (typeof instructor === "object" && instructor !== null
      ? (instructor as Record<string, unknown>).id
      : instructor);
  return String(instructorId ?? "");
}

function TutorLearning() {
  const { user } = useAuth();
  const [courses, setCourses] = useState<ApiCourse[]>([]);
  const [categories, setCategories] = useState<CourseCategory[]>([]);
  const [enrollments, setEnrollments] = useState<TutorLearningEnrollment[]>([]);
  const [progressByCourse, setProgressByCourse] = useState<Record<string, number>>({});
  const [loading, setLoading] = useState(true);
  const [enrollingCourseId, setEnrollingCourseId] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);

  useEffect(() => {
    let active = true;
    if (!user?.id) {
      setLoading(false);
      setError("Your tutor account could not be identified.");
      return () => {
        active = false;
      };
    }

    setLoading(true);
    setError(null);
    Promise.all([
      getCourses(),
      getCourseCategories(),
      getTutorLearningEnrollments(),
      getTutorLearningProgressByCourse(),
    ])
      .then(([availableCourses, availableCategories, learnerEnrollments, progress]) => {
        if (!active) return;
        setCourses(availableCourses);
        setCategories(availableCategories);
        setEnrollments(learnerEnrollments);
        setProgressByCourse(progress);
      })
      .catch((cause: unknown) => {
        if (active) {
          setError(cause instanceof Error ? cause.message : "Could not load learning courses.");
        }
      })
      .finally(() => {
        if (active) setLoading(false);
      });

    return () => {
      active = false;
    };
  }, [user?.id]);

  const dashboardCourses: LearningDashboardCourse[] = courses
    .filter((course) => course.status?.toLowerCase() === "published")
    .filter((course) => getCourseInstructorId(course) !== user?.id)
    .map((course) => {
      const category = categories.find((item) => item.id === String(course.raw.category_id));
      const parent = category?.parent_id
        ? categories.find((item) => item.id === category.parent_id)
        : undefined;
      return {
        id: course.id,
        slug: course.slug,
        title: course.title,
        instructor: course.instructor === "Instructor" ? "Course instructor" : course.instructor,
        category: parent
          ? `${parent.name} / ${category?.name}`
          : (category?.name ?? course.category),
        level: course.level,
        duration: course.duration,
        students:
          course.raw.total_students == null && course.raw.students == null
            ? null
            : Number.isFinite(Number(course.raw.total_students ?? course.raw.students))
              ? Number(course.raw.total_students ?? course.raw.students)
              : null,
        lessons: course.lessons,
        price: course.price,
        image: course.image,
        thumbnail: course.thumbnail,
        color: course.color,
        description: course.description,
        rating: course.rating,
        createdAt: String(course.raw.created_at ?? ""),
      };
    });

  const dashboardEnrollments = enrollments.map((enrollment) => ({
    id: enrollment.id,
    courseId: enrollment.courseId,
    courseTitle: enrollment.courseTitle || "Enrolled course",
    courseSlug:
      enrollment.courseSlug ||
      courses.find((course) => course.id === enrollment.courseId)?.slug ||
      "",
    status: enrollment.status,
    expiresAt: enrollment.expiresAt,
  }));

  async function enroll(course: LearningDashboardCourse) {
    setEnrollingCourseId(course.id);
    setError(null);
    setNotice(null);
    try {
      await enrollAsTutorLearner(course.id);
      const [learnerEnrollments, progress] = await Promise.all([
        getTutorLearningEnrollments(),
        getTutorLearningProgressByCourse(),
      ]);
      setEnrollments(learnerEnrollments);
      setProgressByCourse(progress);
      setNotice(`You are enrolled in ${course.title}.`);
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : "Could not enroll in this course.");
    } finally {
      setEnrollingCourseId(null);
    }
  }

  async function withdraw(enrollment: TutorLearningEnrollment) {
    setError(null);
    setNotice(null);
    try {
      await withdrawTutorFromCourse(enrollment.id);
      const [learnerEnrollments, progress] = await Promise.all([
        getTutorLearningEnrollments(),
        getTutorLearningProgressByCourse(),
      ]);
      setEnrollments(learnerEnrollments);
      setProgressByCourse(progress);
      setNotice(`You withdrew from ${enrollment.courseTitle}.`);
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : "Could not withdraw from this course.");
    }
  }

  if (loading) return <TutorLearningSkeleton variant="catalog" />;

  return (
    <LearningDashboard
      courses={dashboardCourses}
      enrollments={dashboardEnrollments}
      progressByCourse={progressByCourse}
      error={error}
      notice={notice}
      enrollingCourseId={enrollingCourseId}
      onEnroll={(course) => void enroll(course)}
      onWithdraw={withdraw}
      renderDetailsLink={(course, label) => (
        <Link
          to="/tutor/learning/course/$slug"
          params={{ slug: course.slug }}
          className="learning-details-link"
        >
          {label}
        </Link>
      )}
      renderStudyLink={(course, label, className) => (
        <Link to="/tutor/learning/$slug" params={{ slug: course.slug }} className={className}>
          <span className="inline-flex items-center gap-1.5">
            <Play className="h-3.5 w-3.5 fill-current" aria-hidden="true" />
            {label}
          </span>
        </Link>
      )}
    />
  );
}
