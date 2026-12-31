import { useNavigate } from "@tanstack/react-router";
import type { Course } from "@/lib/api";
import { resolveCourseThumbnail } from "@/components/course-thumb";
import { EmeraldCourseCard } from "../../../emerald-ui";

export function CourseCard({ course, href }: { course: Course; href?: string }) {
  const navigate = useNavigate();
  const to = href ?? "/student/course/$slug";
  const isFree = course.price.toLowerCase() === "free" || course.price === "$0";
  const canContinue = course.progress != null && course.progress > 0;
  const parsedDays = Number.parseInt(course.duration, 10);
  const bannerVariant = /excel|spreadsheet|analytics/i.test(`${course.category} ${course.title}`)
    ? "excel"
    : /prompt|ai|engineering/i.test(`${course.category} ${course.title}`)
      ? "prompt"
      : "word";

  return (
    <EmeraldCourseCard
      title={course.title}
      author={course.instructor && !/^(Instructor|Tutor)$/i.test(course.instructor) ? course.instructor : "Tutor"}
      description={course.summary || course.description}
      category={course.category || course.level || "Course"}
      track={course.level || ""}
      thumbnail={resolveCourseThumbnail(course.thumbnail)}
      bannerVariant={bannerVariant}
      level={course.level || ""}
      lessonsCount={course.lessons}
      durationDays={Number.isFinite(parsedDays) ? parsedDays : 30}
      learnersCount={course.students}
      price={course.price}
      isFree={isFree}
      continueLabel={canContinue ? "Continue" : "Enroll"}
      onView={() => navigate({ to, params: { slug: course.slug } })}
    />
  );
}
