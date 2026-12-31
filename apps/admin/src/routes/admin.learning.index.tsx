import { createFileRoute, Link } from "@tanstack/react-router";
import { Play } from "lucide-react";
import { useCallback, useEffect, useState } from "react";
import {
  LearningDashboard,
  type LearningDashboardCourse,
} from "../../../student/src/components/learning-dashboard";
import { TutorLearningSkeleton } from "../../../tutor/src/components/tutor-learning-skeleton";
import {
  enrollAdminInCourse,
  getAdminLearningHomeData,
  getAdminLearningProgressByCourse,
  withdrawAdminFromCourse,
  type AdminLearnerEnrollment,
  type AdminLearningCourse,
} from "@/lib/admin-learning";

export const Route = createFileRoute("/admin/learning/")({
  component: AdminLearning,
});

function getCourseInstructorId(course: AdminLearningCourse) {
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

function AdminLearning() {
  const [courses, setCourses] = useState<AdminLearningCourse[]>([]);
  const [enrollments, setEnrollments] = useState<AdminLearnerEnrollment[]>([]);
  const [userId, setUserId] = useState("");
  const [progressByCourse, setProgressByCourse] = useState<Record<string, number>>({});
  const [loading, setLoading] = useState(true);
  const [enrollingCourseId, setEnrollingCourseId] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);

  const loadData = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const [data, progress] = await Promise.all([
        getAdminLearningHomeData(),
        getAdminLearningProgressByCourse(),
      ]);
      setCourses(data.courses);
      setEnrollments(data.enrollments);
      setUserId(data.userId);
      setProgressByCourse(progress);
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : "Could not load learning courses.");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void loadData();
  }, [loadData]);

  const dashboardCourses: LearningDashboardCourse[] = courses
    .filter((course) => getCourseInstructorId(course) !== userId)
    .map((course) => ({
      id: course.id,
      slug: course.slug,
      title: course.title,
      instructor: course.instructor,
      category: course.category,
      level: course.level,
      duration: course.duration,
      students: course.students,
      lessons: course.lessons,
      price: course.price,
      image: course.image,
      thumbnail: course.thumbnailUrl,
      color: course.color,
      description: course.description,
      rating: course.rating,
      createdAt: course.createdAt,
    }));

  const dashboardEnrollments = enrollments.map((enrollment) => ({
    id: enrollment.id,
    courseId: enrollment.courseId,
    courseTitle: enrollment.courseTitle,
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
      await enrollAdminInCourse(course.id);
      const [data, progress] = await Promise.all([
        getAdminLearningHomeData(),
        getAdminLearningProgressByCourse(),
      ]);
      setCourses(data.courses);
      setEnrollments(data.enrollments);
      setUserId(data.userId);
      setProgressByCourse(progress);
      setNotice(`You are enrolled in ${course.title}.`);
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : "Could not enroll in this course.");
    } finally {
      setEnrollingCourseId(null);
    }
  }

  async function withdraw(enrollment: AdminLearnerEnrollment) {
    setError(null);
    setNotice(null);
    try {
      await withdrawAdminFromCourse(enrollment.id);
      const [data, progress] = await Promise.all([
        getAdminLearningHomeData(),
        getAdminLearningProgressByCourse(),
      ]);
      setCourses(data.courses);
      setEnrollments(data.enrollments);
      setUserId(data.userId);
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
          to="/admin/learning/course/$slug"
          params={{ slug: course.slug }}
          className="learning-details-link"
        >
          {label}
        </Link>
      )}
      renderStudyLink={(course, label, className) => (
        <Link to="/admin/learning/$slug" params={{ slug: course.slug }} className={className}>
          <span className="inline-flex items-center gap-1.5">
            <Play className="h-3.5 w-3.5 fill-current" aria-hidden="true" />
            {label}
          </span>
        </Link>
      )}
    />
  );
}
