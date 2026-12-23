import { createFileRoute, useNavigate } from "@tanstack/react-router";
import {
  CourseForumsInterface,
  type ForumCourseReference,
} from "../components/course-forums-interface";
import { StudentPageSkeleton } from "../components/student-page-skeleton";
import { getMyEnrollments } from "@/lib/api";

export const Route = createFileRoute("/student/forum/")({
  component: StudentCourseForums,
  pendingComponent: () => <StudentPageSkeleton variant="forum" />,
});

async function getStudentForumCourses(): Promise<ForumCourseReference[]> {
  const enrollments = await getMyEnrollments();
  return enrollments.flatMap((enrollment) =>
    enrollment.course
      ? [{
          id: enrollment.course.id,
          title: enrollment.course.title,
          thumbnail: enrollment.course.thumbnail,
          profilePicture: enrollment.course.instructorAvatar,
          image: enrollment.course.image,
          color: enrollment.course.color,
        }]
      : [],
  );
}

function StudentCourseForums() {
  const navigate = useNavigate();
  return (
    <CourseForumsInterface
      getCourses={getStudentForumCourses}
      onOpenDiscussion={(discussionId) =>
        void navigate({ to: "/student/forum/$discussionId", params: { discussionId } })
      }
    />
  );
}
