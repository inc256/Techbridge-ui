import { createFileRoute, useNavigate } from "@tanstack/react-router";
import {
  CourseForumsInterface,
  type ForumCourseReference,
} from "../../../student/src/components/course-forums-interface";
import { StudentPageSkeleton } from "../../../student/src/components/student-page-skeleton";
import { createCourseForum, getTutorCourses } from "@/lib/api";

export const Route = createFileRoute("/tutor/forum")({
  component: TutorCourseForums,
  pendingComponent: () => <StudentPageSkeleton variant="forum" />,
});

async function getTutorForumCourses(): Promise<ForumCourseReference[]> {
  const courses = await getTutorCourses();
  return courses.map(({ id, title, thumbnail, image, color }) => ({
    id,
    title,
    thumbnail,
    image,
    color,
  }));
}

function TutorCourseForums() {
  const navigate = useNavigate();
  return (
    <CourseForumsInterface
      getCourses={getTutorForumCourses}
      createCourseForum={createCourseForum}
      onOpenDiscussion={(discussionId) =>
        void navigate({ to: "/tutor/forum/$discussionId", params: { discussionId } })
      }
    />
  );
}
