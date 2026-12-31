// apps/student/src/routes/student.my-learning.tsx
import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { StudentPageSkeleton } from "@/components/student-page-skeleton";
import { useEffect, useState } from "react";
import {
  AlertCircle,
  BookOpen,
  ChevronRight,
  Clock,
  Star,
  Users,
  Play,
  CheckCircle,
  Heart,
} from "lucide-react";
import { getLocalWishlistCourses, getMyEnrollments, withdrawFromCourse } from "@/lib/api";
import type { Course } from "@/lib/api";
import { EmeraldCourseCard } from "../../../emerald-ui";
import { resolveCourseThumbnail } from "@/components/course-thumb";

export const Route = createFileRoute("/student/my-learning")({
  component: MyLearning,
  pendingComponent: () => <StudentPageSkeleton variant="learning" />,
});

interface Enrollment {
  id: string;
  course: Course | null;
  status: string;
  progress?: number;
  enrolledAt?: string;
}

const tabs = [
  { key: "in-progress", label: "In Progress", icon: Play },
  { key: "completed", label: "Completed", icon: CheckCircle },
  { key: "wishlist", label: "Wishlist", icon: Heart },
];

function MyLearning() {
  const [enrollments, setEnrollments] = useState<Enrollment[]>([]);
  const [wishlistCourses, setWishlistCourses] = useState<Course[]>([]);
  const [tab, setTab] = useState<string>("in-progress");
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);
  const [withdrawingEnrollmentId, setWithdrawingEnrollmentId] = useState<string | null>(null);

  useEffect(() => {
    const loadData = async () => {
      setIsLoading(true);
      setError(null);
      try {
        // Load enrollments
        const enrollmentData = await getMyEnrollments();
        setEnrollments(Array.isArray(enrollmentData) ? enrollmentData : []);

        // Load wishlist
        try {
          const wishlistData = getLocalWishlistCourses();
          setWishlistCourses(Array.isArray(wishlistData) ? wishlistData : []);
        } catch (e) {
          console.error("Failed to load wishlist:", e);
          setWishlistCourses([]);
        }
      } catch (err) {
        console.error("Failed to load learning data:", err);
        setError("Could not load your courses. Please try again.");
      } finally {
        setIsLoading(false);
      }
    };
    loadData();
  }, []);

  async function withdraw(enrollment: Enrollment) {
    if (
      !enrollment.id ||
      !window.confirm(
        `Withdraw from ${enrollment.course?.title ?? "this course"}? You will lose learner access. This does not automatically refund any payment.`,
      )
    ) {
      return;
    }
    setWithdrawingEnrollmentId(enrollment.id);
    setError(null);
    setNotice(null);
    try {
      await withdrawFromCourse(enrollment.id);
      setEnrollments(await getMyEnrollments());
      setNotice(`You withdrew from ${enrollment.course?.title ?? "the course"}.`);
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : "Could not withdraw from this course.");
    } finally {
      setWithdrawingEnrollmentId(null);
    }
  }

  // Show progress only when the API supplies it.
  const courses = enrollments
    .filter((e) => e.course)
    .map((e) => {
      const course = e.course as Course;
      const progress =
        e.status?.toLowerCase() === "completed" ? 100 : (e.progress ?? course.progress);
      return {
        ...course,
        enrollmentId: e.id,
        progress,
        enrollmentStatus: e.status,
        enrolledAt: e.enrolledAt,
      };
    });

  const completed = courses.filter(
    (course) => course.enrollmentStatus?.toLowerCase() === "completed" || course.progress === 100,
  );
  const inProgress = courses.filter((course) => !completed.includes(course));
  const wishlist = wishlistCourses;

  const getTabContent = () => {
    switch (tab) {
      case "in-progress":
        return {
          items: inProgress,
          emptyMessage: "No courses in progress",
          emptySub: "Enroll in a course to start learning",
        };
      case "completed":
        return {
          items: completed,
          emptyMessage: "No completed courses yet",
          emptySub: "Complete a course to see it here",
        };
      case "wishlist":
        return {
          items: wishlist,
          emptyMessage: "Your wishlist is empty",
          emptySub: "Save courses you're interested in",
        };
      default:
        return { items: [], emptyMessage: "No courses", emptySub: "" };
    }
  };

  const { items: displayItems, emptyMessage, emptySub } = getTabContent();

  if (isLoading) {
    return <StudentPageSkeleton variant="learning" />;
  }

  if (error) {
    return (
      <div className="flex items-center justify-center min-h-[60vh] px-4">
        <div className="text-center max-w-md p-6 bg-red-50 rounded-xl">
          <AlertCircle className="mx-auto mb-4 h-10 w-10 text-red-500" />
          <p className="text-gray-700 mb-2">{error}</p>
          <button
            onClick={() => window.location.reload()}
            className="px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition-colors"
          >
            Try again
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-4 sm:space-y-6 lg:space-y-8 p-3 sm:p-4 md:p-6 lg:p-8 max-w-7xl mx-auto">
      {notice && (
        <p
          role="status"
          className="rounded-lg border border-emerald-200 bg-emerald-50 p-4 text-sm text-emerald-800"
        >
          {notice}
        </p>
      )}
      {error && (
        <p
          role="alert"
          className="rounded-lg border border-red-200 bg-red-50 p-4 text-sm text-red-700"
        >
          {error}
        </p>
      )}
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-3 sm:gap-4">
        <div>
          <h2 className="text-xl sm:text-2xl md:text-3xl font-bold text-gray-900">My Learning</h2>
          <p className="text-xs sm:text-sm text-gray-500 mt-0.5">
            Continue where you left off, revisit completed courses, or plan what's next
          </p>
        </div>
        <div className="flex items-center gap-2">
          <span className="text-[10px] sm:text-xs text-gray-400 bg-gray-100 px-2.5 py-1 rounded-full">
            {inProgress.length + completed.length} total
          </span>
        </div>
      </div>

      {/* Tabs */}
      <div className="bg-white rounded-xl sm:rounded-2xl border border-gray-200 p-1.5 sm:p-2 shadow-sm overflow-x-auto">
        <div className="flex gap-0.5 sm:gap-1 min-w-max">
          {tabs.map((t) => {
            const Icon = t.icon;
            const isActive = tab === t.key;
            const count =
              t.key === "in-progress"
                ? inProgress.length
                : t.key === "completed"
                  ? completed.length
                  : wishlist.length;
            return (
              <button
                key={t.key}
                onClick={() => setTab(t.key)}
                className={`flex items-center gap-1.5 sm:gap-2 px-3 sm:px-4 md:px-5 py-1.5 sm:py-2 rounded-lg sm:rounded-xl text-xs sm:text-sm font-medium transition-all active:scale-95 touch-manipulation ${
                  isActive
                    ? "bg-primary text-primary-foreground shadow-sm"
                    : "text-gray-600 hover:bg-secondary"
                }`}
              >
                <Icon
                  className={`h-3.5 w-3.5 sm:h-4 sm:w-4 ${isActive ? "text-white" : "text-gray-400"}`}
                />
                <span className="hidden xs:inline">{t.label}</span>
                <span className="inline xs:hidden">{t.label.split(" ")[0]}</span>
                <span
                  className={`text-[10px] sm:text-xs px-1.5 sm:px-2 py-0.5 rounded-full ${
                    isActive ? "bg-white/20 text-white" : "bg-gray-200 text-gray-600"
                  }`}
                >
                  {count}
                </span>
              </button>
            );
          })}
        </div>
      </div>

      {/* Course Grid */}
      {displayItems.length === 0 ? (
        <div className="bg-white rounded-xl sm:rounded-2xl border border-gray-200 p-8 sm:p-12 md:p-16 text-center shadow-sm">
          <div className="flex flex-col items-center">
            <div className="w-14 h-14 sm:w-16 sm:h-16 rounded-full bg-blue-50 flex items-center justify-center text-blue-600 mb-3 sm:mb-4">
              {tab === "in-progress" ? (
                <BookOpen className="h-7 w-7 sm:h-8 sm:w-8" />
              ) : tab === "completed" ? (
                <CheckCircle className="h-7 w-7 sm:h-8 sm:w-8" />
              ) : (
                <Heart className="h-7 w-7 sm:h-8 sm:w-8" />
              )}
            </div>
            <h3 className="text-base sm:text-lg font-semibold text-gray-900">{emptyMessage}</h3>
            <p className="text-xs sm:text-sm text-gray-500 mt-1">{emptySub}</p>
            <Link
              to="/student/explore"
              className="mt-4 sm:mt-5 inline-flex items-center gap-1.5 rounded-xl bg-blue-600 px-4 sm:px-6 py-2 sm:py-2.5 text-xs sm:text-sm font-medium text-white hover:bg-blue-700 transition-colors active:scale-95 touch-manipulation"
            >
              Browse courses
              <ChevronRight className="h-3.5 w-3.5 sm:h-4 sm:w-4" />
            </Link>
          </div>
        </div>
      ) : (
        <div className="grid grid-cols-1 xs:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-3 sm:gap-4 md:gap-6">
          {displayItems.map((course) => (
            <CourseCard
              key={course.enrollmentId ?? course.id}
              course={course}
              tab={tab}
              onWithdraw={withdraw}
              withdrawing={Boolean(
                course.enrollmentId && withdrawingEnrollmentId === course.enrollmentId,
              )}
            />
          ))}
        </div>
      )}
    </div>
  );
}

// Course Card Component
function CourseCard({
  course,
  tab,
  onWithdraw,
  withdrawing,
}: {
  course: Course & { enrollmentStatus?: string; enrollmentId?: string };
  tab: string;
  onWithdraw: (enrollment: Enrollment) => void;
  withdrawing: boolean;
}) {
  const navigate = useNavigate();
  const progress = course.progress;
  const isCompleted = course.enrollmentStatus?.toLowerCase() === "completed" || progress === 100;
  const isInProgress = progress != null && progress > 0 && progress < 100;
  const status =
    tab === "wishlist"
      ? "Saved"
      : isCompleted
        ? "Completed"
        : isInProgress
          ? "In Progress"
          : "Enrolled";
  const parsedDays = Number.parseInt(course.duration, 10);
  const bannerVariant = /excel|spreadsheet|analytics/i.test(`${course.category} ${course.title}`)
    ? "excel"
    : /prompt|ai|engineering/i.test(`${course.category} ${course.title}`)
      ? "prompt"
      : "word";
  const isFree = String(course.price).toLowerCase() === "free" || course.price === "$0";
  return (
    <EmeraldCourseCard
      title={course.title}
      author={course.instructor || "Instructor"}
      description={course.summary || course.description}
      category={course.category || "Course"}
      track={course.level || ""}
      thumbnail={resolveCourseThumbnail(course.thumbnail)}
      bannerVariant={bannerVariant}
      level={course.level || ""}
      lessonsCount={course.lessons}
      durationDays={Number.isFinite(parsedDays) ? parsedDays : 30}
      learnersCount={course.students}
      price={course.price || "Free"}
      isFree={isFree}
      status={status}
      progress={tab === "wishlist" ? undefined : progress}
      continueLabel={tab === "wishlist" ? "View saved course" : isCompleted ? "Review" : "Continue"}
      onView={() => navigate({ to: "/student/course/$slug", params: { slug: course.slug } })}
      footerAction={
        tab !== "wishlist" && course.enrollmentId ? (
          <div className="flex items-center gap-2">
            <button
              type="button"
              className="emerald-course-view"
              onClick={() =>
                navigate({ to: "/student/course/$slug", params: { slug: course.slug } })
              }
            >
              {isCompleted ? "Review" : "Continue"}
            </button>
            <button
              type="button"
              className="btn btn-ghost btn-sm text-destructive"
              disabled={withdrawing}
              onClick={() =>
                onWithdraw({
                  id: course.enrollmentId ?? "",
                  course,
                  status: course.enrollmentStatus ?? "Active",
                })
              }
            >
              {withdrawing ? "Withdrawing…" : "Withdraw"}
            </button>
          </div>
        ) : undefined
      }
    />
  );
}

export default MyLearning;
