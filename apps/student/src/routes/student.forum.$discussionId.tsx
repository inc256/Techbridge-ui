import { createFileRoute, useNavigate } from "@tanstack/react-router";
import { ForumDiscussionInterface } from "../components/forum-discussion-interface";
import { StudentPageSkeleton } from "../components/student-page-skeleton";
import { useAuth } from "@/lib/auth";

export const Route = createFileRoute("/student/forum/$discussionId")({
  component: StudentForumDiscussion,
  pendingComponent: () => <StudentPageSkeleton variant="chat" />,
});

function StudentForumDiscussion() {
  const { discussionId } = Route.useParams();
  const { user } = useAuth();
  const navigate = useNavigate();
  return (
    <ForumDiscussionInterface
      key={discussionId}
      discussionId={discussionId}
      user={user}
      onBack={() => void navigate({ to: "/student/forum/" })}
    />
  );
}
