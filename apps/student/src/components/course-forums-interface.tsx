import { AlertCircle, ArrowLeft, ArrowRight, Search, Users, X } from "lucide-react";
import { useEffect, useState, type FormEvent } from "react";
import {
  createDiscussionPost,
  createForumDiscussion,
  getCourseForum,
  getDiscussionPosts,
  getForumDiscussions,
  type ForumDiscussion,
  type ForumPost,
} from "@/lib/api";
import { CourseThumb } from "./course-thumb";
import { StudentPageSkeleton } from "./student-page-skeleton";
import { Skeleton } from "@/components/ui/skeleton";

type CourseForumView = {
  id: string;
  courseId: string;
  forumId: string | null;
  title: string;
  thumbnail: string | null;
  image: string;
  color: string;
  updatedAt: string;
  previewAuthor: string;
  preview: string;
  discussions: ForumDiscussion[];
};

export type ForumCourseReference = {
  id: string;
  title: string;
  thumbnail?: string | null;
  profilePicture?: string | null;
  image?: string;
  color?: string;
};

type CourseForumsInterfaceProps = {
  getCourses: () => Promise<ForumCourseReference[]>;
  onOpenDiscussion: (discussionId: string) => void;
  createCourseForum?: (courseId: string) => Promise<{ id: string }>;
};

function isNotFound(error: unknown) {
  return (
    typeof error === "object" &&
    error !== null &&
    "status" in error &&
    (error as { status?: number }).status === 404
  );
}

function formatForumDate(value?: string) {
  if (!value) return "Recently";
  const date = new Date(value);
  return Number.isNaN(date.getTime())
    ? "Recently"
    : date.toLocaleDateString(undefined, { month: "short", day: "numeric" });
}

function getInitials(value: string) {
  return (
    value
      .trim()
      .split(/\s+/)
      .slice(0, 2)
      .map((part) => part[0]?.toUpperCase() ?? "")
      .join("") || "?"
  );
}

function getPostAuthor(post: ForumPost) {
  const raw =
    typeof post.raw === "object" && post.raw !== null ? (post.raw as Record<string, any>) : {};
  const author = raw.author ?? raw.user ?? {};
  return String(
    raw.author_name ??
      raw.full_name ??
      author.full_name ??
      author.name ??
      [author.first_name, author.second_name].filter(Boolean).join(" ") ??
      "Student",
  );
}

export function CourseForumsInterface({
  getCourses,
  onOpenDiscussion,
  createCourseForum: createCourseForumForCourse,
}: CourseForumsInterfaceProps) {
  const [forums, setForums] = useState<CourseForumView[]>([]);
  const [selectedForumId, setSelectedForumId] = useState("");
  const [mobileView, setMobileView] = useState<"courses" | "discussions">("courses");
  const [query, setQuery] = useState("");
  const [showComposer, setShowComposer] = useState(false);
  const [topicTitle, setTopicTitle] = useState("");
  const [topicContent, setTopicContent] = useState("");
  const [composerError, setComposerError] = useState("");
  const [actionError, setActionError] = useState("");
  const [postsByDiscussion, setPostsByDiscussion] = useState<Record<string, ForumPost[]>>({});
  const [loading, setLoading] = useState(true);
  const [loadingPosts, setLoadingPosts] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [postsError, setPostsError] = useState<string | null>(null);
  const [savingDiscussion, setSavingDiscussion] = useState(false);
  const [reloadAttempt, setReloadAttempt] = useState(0);

  useEffect(() => {
    let active = true;
    setLoading(true);
    setError(null);
    getCourses()
      .then(async (courses) => {
        const courseForums = await Promise.all(
          courses.map(async (course) => {
            try {
              const forum: Awaited<ReturnType<typeof getCourseForum>> | null = await getCourseForum(
                course.id,
              );
              if (!forum && !createCourseForumForCourse) return null;
              const discussions = forum ? await getForumDiscussions(forum.id) : [];
              discussions.sort(
                (left, right) =>
                  Date.parse(right.updated_at ?? "") - Date.parse(left.updated_at ?? ""),
              );
              const latestDiscussion = discussions[0];
              const entry: CourseForumView = {
                id: course.id,
                courseId: course.id,
                forumId: forum === null ? null : forum.id,
                title: course.title,
                thumbnail: course.thumbnail ?? course.profilePicture ?? null,
                image: course.image ?? "default",
                color: course.color ?? "#15803d",
                updatedAt: formatForumDate(latestDiscussion?.updated_at),
                previewAuthor: latestDiscussion?.title ?? (forum ? "Course forum" : "Course"),
                preview: latestDiscussion
                  ? "Open the discussion to read and reply."
                  : forum
                    ? "No discussions yet."
                    : "A forum has not been created yet.",
                discussions,
              };
              return entry;
            } catch (cause) {
              if (isNotFound(cause)) return null;
              throw cause;
            }
          }),
        );
        if (!active) return;
        const availableForums = courseForums.filter(
          (forum): forum is CourseForumView => forum !== null,
        );
        setForums(availableForums);
        setSelectedForumId((current) =>
          availableForums.some((forum) => forum.id === current)
            ? current
            : (availableForums[0]?.id ?? ""),
        );
      })
      .catch((cause: unknown) => {
        if (active)
          setError(cause instanceof Error ? cause.message : "Could not load course forums.");
      })
      .finally(() => {
        if (active) setLoading(false);
      });

    return () => {
      active = false;
    };
  }, [createCourseForumForCourse, getCourses, reloadAttempt]);

  const search = query.trim().toLowerCase();
  const visibleForums = forums.filter(
    (forum) =>
      forum.title.toLowerCase().includes(search) ||
      forum.preview.toLowerCase().includes(search) ||
      forum.previewAuthor.toLowerCase().includes(search),
  );
  const selectedForum =
    visibleForums.find((forum) => forum.id === selectedForumId) ?? visibleForums[0];

  useEffect(() => {
    if (!selectedForum) {
      setPostsByDiscussion({});
      return;
    }

    let active = true;
    setLoadingPosts(true);
    setPostsError(null);
    Promise.all(
      selectedForum.discussions.map(
        async (discussion) => [discussion.id, await getDiscussionPosts(discussion.id)] as const,
      ),
    )
      .then((entries) => {
        if (active) setPostsByDiscussion(Object.fromEntries(entries));
      })
      .catch((cause: unknown) => {
        if (active)
          setPostsError(
            cause instanceof Error ? cause.message : "Could not load discussion previews.",
          );
      })
      .finally(() => {
        if (active) setLoadingPosts(false);
      });

    return () => {
      active = false;
    };
  }, [selectedForum?.id, selectedForum?.discussions]);

  async function handleCreateDiscussion(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!selectedForum?.forumId) {
      setComposerError("Select a course forum first.");
      return;
    }
    if (!topicTitle.trim() || !topicContent.trim()) {
      setComposerError("Enter both a topic and a message.");
      return;
    }

    setSavingDiscussion(true);
    setComposerError("");
    setActionError("");
    let createdDiscussionId = "";
    try {
      const response = await createForumDiscussion(selectedForum.forumId, topicTitle.trim());
      const record = response?.discussion ?? response;
      createdDiscussionId = String(record?.id ?? "");
      if (!createdDiscussionId) throw new Error("The API did not return the new discussion ID.");
      await createDiscussionPost(createdDiscussionId, topicContent.trim());
      setTopicTitle("");
      setTopicContent("");
      setShowComposer(false);
      setReloadAttempt((attempt) => attempt + 1);
    } catch (cause) {
      const message = cause instanceof Error ? cause.message : "Could not start this discussion.";
      if (createdDiscussionId) {
        setShowComposer(false);
        setActionError(
          `The topic was created, but its opening message could not be posted: ${message}`,
        );
        setReloadAttempt((attempt) => attempt + 1);
      } else {
        setComposerError(message);
      }
    } finally {
      setSavingDiscussion(false);
    }
  }

  async function handleCreateForum() {
    if (!selectedForum || !createCourseForumForCourse) return;
    setSavingDiscussion(true);
    setActionError("");
    try {
      const forum = await createCourseForumForCourse(selectedForum.courseId);
      setForums((current) =>
        current.map((entry) =>
          entry.id === selectedForum.id
            ? {
                ...entry,
                forumId: forum.id,
                previewAuthor: "Course forum",
                preview: "No discussions yet.",
              }
            : entry,
        ),
      );
    } catch (cause) {
      setActionError(cause instanceof Error ? cause.message : "Could not create the course forum.");
    } finally {
      setSavingDiscussion(false);
    }
  }

  if (loading) {
    return <StudentPageSkeleton variant="forum" />;
  }

  return (
    <div className="flex h-full min-h-0 w-full flex-col">
      {actionError && (
        <p
          role="alert"
          className="mb-3 shrink-0 rounded-xl border border-destructive/30 bg-destructive/5 p-3 text-sm text-destructive"
        >
          {actionError}
        </p>
      )}
      {error && (
        <div
          role="alert"
          className="mb-3 flex shrink-0 items-center justify-between gap-3 rounded-xl border border-destructive/30 bg-destructive/5 p-3 text-sm text-destructive"
        >
          <span>{error}</span>
          <button
            type="button"
            onClick={() => setReloadAttempt((attempt) => attempt + 1)}
            className="font-medium underline"
          >
            Try again
          </button>
        </div>
      )}
      <section className="flex min-h-0 w-full flex-1 flex-col overflow-hidden bg-card min-[901px]:flex-row">
        <aside
          className={`${mobileView === "discussions" ? "hidden min-[901px]:flex" : "flex"} h-full min-h-0 w-full shrink-0 flex-col border-b border-border bg-card min-[901px]:h-auto min-[901px]:w-[min(380px,40%)] min-[901px]:min-h-0 min-[901px]:border-b-0 min-[901px]:border-r`}
        >
          <label className="relative block border-b border-border p-4 sm:p-5">
            <Search
              className="absolute left-8 top-1/2 h-5 w-5 -translate-y-1/2 text-foreground"
              aria-hidden="true"
            />
            <input
              type="search"
              value={query}
              onChange={(event) => setQuery(event.target.value)}
              aria-label="Search course forums"
              placeholder="Search for Course Forum!"
              className="w-full rounded-lg border-2 border-[#166534] bg-background py-3 pl-11 pr-10 text-base text-foreground outline-none placeholder:text-muted-foreground focus:ring-2 focus:ring-[#166534]/20 sm:text-sm"
            />
            {query && (
              <button
                type="button"
                onClick={() => setQuery("")}
                aria-label="Clear forum search"
                className="absolute right-7 top-1/2 grid h-8 w-8 -translate-y-1/2 place-items-center rounded-md text-muted-foreground hover:bg-secondary"
              >
                <X className="h-4 w-4" aria-hidden="true" />
              </button>
            )}
          </label>

          <div className="min-h-0 flex-1 overflow-y-auto" aria-label="Course forums">
            {loading ? (
              <div className="space-y-3 p-4" aria-busy="true">
                {[0, 1, 2, 3].map((item) => (
                  <Skeleton key={item} className="h-16 w-full rounded-lg" />
                ))}
              </div>
            ) : visibleForums.length === 0 ? (
              <p className="p-6 text-center text-sm text-muted-foreground">
                {forums.length === 0
                  ? "No course forums are available yet."
                  : "No course forums match your search."}
              </p>
            ) : (
              visibleForums.map((forum) => (
                <button
                  key={forum.id}
                  type="button"
                  onClick={() => {
                    setSelectedForumId(forum.id);
                    setMobileView("discussions");
                  }}
                  aria-pressed={selectedForum?.id === forum.id}
                  className={`flex w-full items-center border-b border-border px-4 py-3 text-left transition-colors hover:bg-secondary/50 sm:px-5 sm:py-4 ${
                    selectedForum?.id === forum.id ? "bg-[#166534]/5" : "bg-card"
                  }`}
                >
                  <span className="mr-3 grid h-11 w-11 shrink-0 place-items-center overflow-hidden rounded-full bg-secondary text-xs font-semibold text-[#166534] dark:text-emerald-300 sm:mr-4 sm:h-[50px] sm:w-[50px]">
                    <CourseThumb
                      variant={forum.image}
                      color={forum.color}
                      thumbnail={forum.thumbnail}
                      title={`${forum.title} forum`}
                      className="h-full w-full"
                    />
                  </span>
                  <span className="flex min-w-0 flex-1 flex-col">
                    <span className="mb-1 flex items-center justify-between gap-2">
                      <span className="truncate text-sm font-semibold text-foreground">
                        {forum.title}
                      </span>
                      <time className="shrink-0 text-[11px] text-muted-foreground sm:text-xs">
                        {forum.updatedAt}
                      </time>
                    </span>
                    <span className="truncate text-xs text-muted-foreground sm:text-sm">
                      {forum.previewAuthor}: {forum.preview}
                    </span>
                  </span>
                </button>
              ))
            )}
          </div>
        </aside>

        <section
          className={`${mobileView === "courses" ? "hidden min-[901px]:flex" : "flex"} min-h-0 min-w-0 flex-1 flex-col bg-card`}
          aria-label="Selected course forum"
        >
          {selectedForum ? (
            <>
              <header className="relative flex shrink-0 flex-col items-center bg-[#166534] px-4 py-5 text-center text-white dark:bg-[#111b16] sm:py-7">
                <button
                  type="button"
                  onClick={() => setMobileView("courses")}
                  aria-label="Back to course forums"
                  className="absolute left-3 top-3 rounded-full p-2 text-white/80 transition-colors hover:bg-white/10 min-[901px]:hidden"
                >
                  <ArrowLeft className="h-5 w-5" aria-hidden="true" />
                </button>
                <div className="mb-3 h-16 w-16 overflow-hidden rounded-full border-[3px] border-emerald-300/60 bg-white/10 sm:mb-4 sm:h-[90px] sm:w-[90px]">
                  <CourseThumb
                    variant={selectedForum.image}
                    color={selectedForum.color}
                    thumbnail={selectedForum.thumbnail}
                    title={`${selectedForum.title} forum`}
                    className="h-full w-full"
                  />
                </div>
                <h1 className="text-xl font-semibold tracking-wide sm:text-[26px]">
                  {selectedForum.title}
                </h1>
                <p className="mb-4 mt-1 text-xs text-white/75 sm:mb-6 sm:text-sm">
                  Community <span className="mx-2">·</span> {selectedForum.discussions.length}{" "}
                  Discussions
                </p>
                {selectedForum.forumId ? (
                  <button
                    type="button"
                    onClick={() => {
                      setComposerError("");
                      setActionError("");
                      setShowComposer(true);
                    }}
                    className="rounded-full bg-[#22c55e] px-7 py-2.5 text-sm font-semibold text-white transition-colors sm:px-10 sm:py-3 sm:text-base"
                  >
                    Start a Discussion
                  </button>
                ) : (
                  <button
                    type="button"
                    onClick={() => void handleCreateForum()}
                    disabled={savingDiscussion}
                    className="rounded-full bg-[#22c55e] px-7 py-2.5 text-sm font-semibold text-white transition-colors disabled:cursor-wait disabled:opacity-60 sm:px-10 sm:py-3 sm:text-base"
                  >
                    {savingDiscussion ? "Creating..." : "Create course forum"}
                  </button>
                )}
              </header>

              {showComposer && (
                <div
                  className="fixed inset-0 z-[70] grid place-items-center bg-black/50 p-4"
                  role="presentation"
                >
                  <form
                    onSubmit={handleCreateDiscussion}
                    role="dialog"
                    aria-modal="true"
                    aria-labelledby="new-discussion-title"
                    className="w-full max-w-lg space-y-4 rounded-2xl border border-border bg-card p-5 shadow-xl sm:p-6"
                  >
                    <div className="flex items-start justify-between gap-3">
                      <div>
                        <h2
                          id="new-discussion-title"
                          className="text-lg font-semibold text-foreground"
                        >
                          Start a Discussion
                        </h2>
                        <p className="mt-1 text-sm text-muted-foreground">{selectedForum.title}</p>
                      </div>
                      <button
                        type="button"
                        onClick={() => setShowComposer(false)}
                        aria-label="Close discussion form"
                        className="rounded-lg p-2 text-muted-foreground hover:bg-secondary"
                      >
                        <X className="h-4 w-4" aria-hidden="true" />
                      </button>
                    </div>
                    <label className="block space-y-1.5">
                      <span className="text-sm font-medium text-foreground">Topic</span>
                      <input
                        value={topicTitle}
                        onChange={(event) => setTopicTitle(event.target.value)}
                        maxLength={120}
                        required
                        placeholder="What would you like to discuss?"
                        className="w-full rounded-lg border border-border bg-background px-3 py-2.5 text-base text-foreground outline-none focus:ring-2 focus:ring-primary sm:text-sm"
                      />
                    </label>
                    <label className="block space-y-1.5">
                      <span className="text-sm font-medium text-foreground">Message</span>
                      <textarea
                        value={topicContent}
                        onChange={(event) => setTopicContent(event.target.value)}
                        rows={4}
                        required
                        placeholder="Add a little context for the community..."
                        className="w-full resize-y rounded-lg border border-border bg-background px-3 py-2.5 text-base text-foreground outline-none focus:ring-2 focus:ring-primary sm:text-sm"
                      />
                    </label>
                    {composerError && (
                      <p role="alert" className="text-sm text-destructive">
                        {composerError}
                      </p>
                    )}
                    <div className="flex justify-end gap-2">
                      <button
                        type="button"
                        onClick={() => setShowComposer(false)}
                        className="rounded-lg border border-border px-4 py-2 text-sm font-medium text-foreground hover:bg-secondary"
                      >
                        Cancel
                      </button>
                      <button
                        type="submit"
                        disabled={savingDiscussion}
                        className="inline-flex items-center gap-2 rounded-full bg-[#166534] px-5 py-2 text-sm font-semibold text-white transition-colors hover:bg-[#14532d] disabled:cursor-wait disabled:opacity-60 dark:bg-[#111b16] dark:hover:bg-[#18291f]"
                      >
                        {savingDiscussion ? "Starting..." : "Start discussion"}{" "}
                        <ArrowRight className="h-4 w-4" aria-hidden="true" />
                      </button>
                    </div>
                  </form>
                </div>
              )}

              <div
                className="min-h-0 flex-1 overflow-y-auto"
                aria-label={`${selectedForum.title} discussions`}
              >
                {postsError && (
                  <p
                    role="alert"
                    className="m-4 flex items-start gap-2 rounded-lg border border-destructive/30 bg-destructive/5 p-3 text-sm text-destructive"
                  >
                    <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
                    {postsError}
                  </p>
                )}
                {!selectedForum.forumId ? (
                  <div className="grid min-h-48 place-items-center p-8 text-center">
                    <div>
                      <Users className="mx-auto h-9 w-9 text-muted-foreground" aria-hidden="true" />
                      <p className="mt-3 font-medium text-foreground">Course forum not set up</p>
                      <p className="mt-1 text-sm text-muted-foreground">
                        Create a forum to start discussions with your course community.
                      </p>
                    </div>
                  </div>
                ) : (
                  selectedForum.discussions.map((discussion) => {
                    const posts = postsByDiscussion[discussion.id] ?? [];
                    const latestPost = posts[posts.length - 1];
                    const replyCount = Math.max(posts.length - 1, 0);
                    return (
                      <button
                        key={discussion.id}
                        type="button"
                        onClick={() => onOpenDiscussion(discussion.id)}
                        className="flex items-center gap-3 border-b border-border px-4 py-4 transition-colors hover:bg-secondary/40 sm:gap-4 sm:px-7 sm:py-6"
                      >
                        <span className="grid h-11 w-11 shrink-0 place-items-center rounded-full bg-secondary text-xs font-semibold text-primary sm:h-[50px] sm:w-[50px]">
                          {getInitials(discussion.title)}
                        </span>
                        <span className="flex min-w-0 flex-1 flex-col">
                          <span className="mb-1.5 truncate text-sm font-medium text-foreground sm:text-base">
                            {discussion.title}
                          </span>
                          <span className="truncate text-xs text-muted-foreground sm:text-[15px]">
                            {latestPost
                              ? `${getPostAuthor(latestPost)}: ${latestPost.body}`
                              : "No messages yet. Open to start the conversation."}
                          </span>
                        </span>
                        <span className="flex shrink-0 flex-col items-end gap-2">
                          <time className="text-[11px] text-muted-foreground sm:text-sm">
                            {formatForumDate(discussion.updated_at)}
                          </time>
                          {replyCount > 0 && (
                            <span className="grid h-[22px] w-[22px] place-items-center rounded-full bg-[#166534] text-[11px] font-semibold text-white dark:bg-[#111b16]">
                              {replyCount}
                            </span>
                          )}
                        </span>
                      </button>
                    );
                  })
                )}
                {loadingPosts && selectedForum.discussions.length > 0 && (
                  <div className="border-t border-border p-4" aria-busy="true">
                    <Skeleton className="h-14 w-full rounded-lg" />
                  </div>
                )}
              </div>
            </>
          ) : (
            <div className="grid flex-1 place-items-center p-8 text-center">
              <div>
                <Users className="mx-auto h-9 w-9 text-muted-foreground" aria-hidden="true" />
                <p className="mt-3 font-medium text-foreground">
                  {loading
                    ? "Loading course forums..."
                    : forums.length === 0
                      ? "No course forums yet"
                      : "No matching course forums"}
                </p>
                <p className="mt-1 text-sm text-muted-foreground">
                  {forums.length === 0
                    ? "Forums for your enrolled courses will appear here."
                    : "Try another search."}
                </p>
              </div>
            </div>
          )}
        </section>
      </section>
    </div>
  );
}
