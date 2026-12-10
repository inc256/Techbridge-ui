import { createFileRoute, useNavigate } from "@tanstack/react-router";
import { ForumDiscussionInterface } from "../../../student/src/components/forum-discussion-interface";
import { StudentPageSkeleton } from "../../../student/src/components/student-page-skeleton";
import { useAuth } from "@/lib/auth";

export const Route = createFileRoute("/tutor/forum/$discussionId")({
  component: TutorForumDiscussion,
  pendingComponent: () => <StudentPageSkeleton variant="chat" />,
});

function TutorForumDiscussion() {
  const { discussionId } = Route.useParams();
  const { user } = useAuth();
  const navigate = useNavigate();
  return (
    <ForumDiscussionInterface
      key={discussionId}
      discussionId={discussionId}
      user={user}
      onBack={() => void navigate({ to: "/tutor/forum" })}
    />
  );
}
