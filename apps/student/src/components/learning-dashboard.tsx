import { useMemo, useState, type ReactNode } from "react";
import {
  Bookmark,
  BookmarkCheck,
  BookOpen,
  Clock3,
  Filter,
  Play,
  Search,
  Users,
} from "lucide-react";
import { getLocalWishlistCourses, toggleLocalWishlist, type Course } from "../lib/api";

export type LearningDashboardCourse = {
  id: string;
  slug: string;
  title: string;
  instructor: string;
  category: string;
  level: string;
  duration: string;
  students: number | null;
  lessons: number | null;
  price: string;
  image: string;
  thumbnail?: string | null;
  color: string;
  description: string;
  rating: number;
  createdAt?: string;
};

export type LearningDashboardEnrollment = {
  id: string;
  courseId: string;
  courseTitle: string;
  courseSlug: string;
  status: string;
  expiresAt: string;
  progress?: number;
};

type LearningDashboardProps = {
  courses: LearningDashboardCourse[];
  enrollments: LearningDashboardEnrollment[];
  progressByCourse: Record<string, number>;
  error?: string | null;
  notice?: string | null;
  enrollingCourseId?: string | null;
  onEnroll: (course: LearningDashboardCourse) => void;
  renderDetailsLink: (course: LearningDashboardCourse, label: string) => ReactNode;
  renderStudyLink: (course: LearningDashboardCourse, label: string, className: string) => ReactNode;
};

function formatDate(value: string) {
  if (!value) return "";
  const date = new Date(value);
  return Number.isNaN(date.getTime()) ? "" : date.toLocaleDateString();
}

function CourseArtwork({
  course,
  className,
}: {
  course: LearningDashboardCourse;
  className: string;
}) {
  return (
    <div
      className={`relative w-full overflow-hidden ${className}`}
      style={{ backgroundColor: course.color }}
    >
      <div className="absolute inset-0 grid place-items-center bg-gradient-to-br from-black/10 to-black/45 text-white/70">
        <BookOpen className="h-12 w-12" aria-hidden="true" />
      </div>
      {course.thumbnail && (
        <img
          src={course.thumbnail}
          alt={course.title}
          onError={(event) => {
            event.currentTarget.style.display = "none";
          }}
          className="absolute inset-0 h-full w-full object-cover"
        />
      )}
    </div>
  );
}

export function LearningDashboard({
  courses,
  enrollments,
  progressByCourse,
  error,
  notice,
  enrollingCourseId,
  onEnroll,
  renderDetailsLink,
  renderStudyLink,
}: LearningDashboardProps) {
  const [query, setQuery] = useState("");
  const [selectedLevel, setSelectedLevel] = useState("Any level");
  const [selectedCategory, setSelectedCategory] = useState("All");
  const [filtersOpen, setFiltersOpen] = useState(false);
  const [priceFilter, setPriceFilter] = useState<"all" | "free" | "paid">("all");
  const [sortBy, setSortBy] = useState<"popular" | "rating" | "newest">("popular");
  const [bookmarkedSlugs, setBookmarkedSlugs] = useState(
    () => new Set(getLocalWishlistCourses().map((course) => course.slug)),
  );

  const toWishlistCourse = (course: LearningDashboardCourse): Course => ({
    id: course.id,
    slug: course.slug,
    title: course.title,
    instructor: course.instructor,
    instructorTitle: "Course instructor",
    category: course.category,
    level:
      (["General", "Beginner", "Intermediate", "Advanced"] as const).find(
        (level) => level === course.level,
      ) ?? "General",
    duration: course.duration,
    students: course.students ?? 0,
    rating: course.rating,
    reviews: 0,
    certificate: false,
    price: course.price,
    image: course.image,
    thumbnail: course.thumbnail,
    color: course.color,
    description: course.description,
    modules: 0,
    lessons: course.lessons ?? 0,
  });
  const isBookmarked = (course: LearningDashboardCourse) => bookmarkedSlugs.has(course.slug);
  const toggleBookmark = (course: LearningDashboardCourse) => {
    toggleLocalWishlist(toWishlistCourse(course));
    setBookmarkedSlugs(new Set(getLocalWishlistCourses().map((saved) => saved.slug)));
  };

  const enrollmentByCourse = new Map(
    enrollments.map((enrollment) => [enrollment.courseId, enrollment]),
  );
  const enrolledCourses = enrollments.map((enrollment) => ({
    enrollment,
    course: courses.find((course) => course.id === enrollment.courseId),
  }));
  const categories = useMemo(
    () => [...new Set(courses.map((course) => course.category).filter(Boolean))].sort(),
    [courses],
  );
  const levels = useMemo(
    () => [...new Set(courses.map((course) => course.level).filter(Boolean))].sort(),
    [courses],
  );

  const filteredCourses = useMemo(() => {
    const searchTerm = query.trim().toLowerCase();
    return courses
      .filter((course) => {
        const matchesSearch =
          !searchTerm ||
          `${course.title} ${course.description} ${course.category} ${course.instructor}`
            .toLowerCase()
            .includes(searchTerm);
        const matchesLevel = selectedLevel === "Any level" || course.level === selectedLevel;
        const matchesCategory = selectedCategory === "All" || course.category === selectedCategory;
        const isFree = !course.price || course.price.toLowerCase() === "free";
        const matchesPrice =
          priceFilter === "all" ||
          (priceFilter === "free" && isFree) ||
          (priceFilter === "paid" && !isFree);
        return matchesSearch && matchesLevel && matchesCategory && matchesPrice;
      })
      .sort((a, b) => {
        if (sortBy === "rating") return b.rating - a.rating;
        if (sortBy === "newest") {
          return (b.createdAt ?? "").localeCompare(a.createdAt ?? "");
        }
        return (b.students ?? -1) - (a.students ?? -1);
      });
  }, [courses, priceFilter, query, selectedCategory, selectedLevel, sortBy]);

  return (
    <div className="learning-dashboard mx-auto w-full max-w-[1200px] space-y-9 px-1 pb-24 sm:px-2 lg:pb-8">
      <header className="mb-9">
        <h1 className="text-[28px] font-bold leading-tight text-slate-800 dark:text-white">
          My Learning
        </h1>
        <p className="mt-2 text-[15px] text-slate-500 dark:text-slate-400">
          Learn from published courses, continue your enrolled courses, and track your lesson
          progress.
        </p>
      </header>

      {error && (
        <p
          role="alert"
          className="rounded-lg border border-red-200 bg-red-50 p-4 text-sm text-red-700 dark:border-red-900 dark:bg-red-950/30 dark:text-red-300"
        >
          {error}
        </p>
      )}
      {notice && (
        <p
          role="status"
          className="rounded-lg border border-emerald-200 bg-emerald-50 p-4 text-sm text-emerald-800 dark:border-emerald-900 dark:bg-emerald-950/30 dark:text-emerald-300"
        >
          {notice}
        </p>
      )}

      <section aria-labelledby="enrolled-courses-title">
        <h2
          id="enrolled-courses-title"
          className="mb-5 mt-10 text-xl font-bold text-slate-800 dark:text-white"
        >
          Your Enrolled Courses
        </h2>
        {enrolledCourses.length === 0 ? (
          <div className="max-w-[800px] rounded-xl border border-dashed border-slate-200 bg-white p-6 text-sm text-slate-500 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-400">
            You have not enrolled in a course yet. Explore published courses below to get started.
          </div>
        ) : (
          <div className="space-y-4">
            {enrolledCourses.map(({ enrollment, course }) => {
              const status = enrollment.status.toLowerCase();
              const courseSlug = course?.slug || enrollment.courseSlug;
              const progress = progressByCourse[enrollment.courseId] ?? enrollment.progress;
              return (
                <article
                  key={enrollment.id || enrollment.courseId}
                  className="enrolled-course-card flex h-[200px] max-w-[800px] overflow-hidden rounded-xl border border-slate-200 bg-white shadow-sm dark:border-slate-700 dark:bg-slate-900"
                >
                  <div className="enrolled-course-artwork w-[280px] shrink-0 bg-slate-900">
                    <CourseArtwork
                      course={
                        course ?? {
                          id: enrollment.courseId,
                          slug: courseSlug,
                          title: enrollment.courseTitle,
                          instructor: "Course instructor",
                          category: "General",
                          level: "General",
                          duration: "",
                          students: 0,
                          lessons: 0,
                          price: "Free",
                          image: "network",
                          color: "#0f172a",
                          description: "",
                          rating: 0,
                        }
                      }
                      className="h-full w-full"
                    />
                  </div>
                  <div className="flex min-w-0 flex-1 flex-col justify-center px-6 py-4">
                    <div className="mb-1 flex flex-wrap items-center gap-3">
                      <h3 className="text-xl font-bold text-slate-800 dark:text-white">
                        {course?.title ?? enrollment.courseTitle}
                      </h3>
                      <span className="rounded-full bg-emerald-100 px-2 py-0.5 text-[11px] font-semibold uppercase text-emerald-800 dark:bg-emerald-950 dark:text-emerald-300">
                        {status}
                      </span>
                    </div>
                    <p className="mb-3 text-[13px] text-slate-500 dark:text-slate-400">
                      Instructor: {course?.instructor || "Course instructor"}
                      {enrollment.expiresAt ? ` · Due ${formatDate(enrollment.expiresAt)}` : ""}
                    </p>
                    {progress !== undefined && (
                      <div className="mb-4">
                        <div className="mb-1 flex justify-between text-xs font-semibold text-slate-500 dark:text-slate-400">
                          <span>Course Progress</span>
                          <span>{Math.round(progress)}%</span>
                        </div>
                        <div
                          className="h-2 overflow-hidden rounded-full bg-slate-100 dark:bg-slate-800"
                          role="progressbar"
                          aria-label={`${course?.title ?? enrollment.courseTitle} progress`}
                          aria-valuemin={0}
                          aria-valuemax={100}
                          aria-valuenow={Math.round(progress)}
                        >
                          <div
                            className="h-full rounded-full bg-[#198754]"
                            style={{ width: `${Math.min(100, Math.max(0, progress))}%` }}
                          />
                        </div>
                      </div>
                    )}
                    <div className="flex flex-wrap items-center gap-3">
                      {status !== "expired" && courseSlug
                        ? renderStudyLink(
                            course ?? {
                              id: enrollment.courseId,
                              slug: courseSlug,
                              title: enrollment.courseTitle,
                              instructor: "",
                              category: "General",
                              level: "General",
                              duration: "",
                              students: 0,
                              lessons: 0,
                              price: "Free",
                              image: "network",
                              color: "#0f172a",
                              description: "",
                              rating: 0,
                            },
                            "Resume Learning",
                            "learning-primary-button",
                          )
                        : courseSlug
                          ? renderDetailsLink(
                              course ?? {
                                id: enrollment.courseId,
                                slug: courseSlug,
                                title: enrollment.courseTitle,
                                instructor: "",
                                category: "General",
                                level: "General",
                                duration: "",
                                students: 0,
                                lessons: 0,
                                price: "Free",
                                image: "network",
                                color: "#0f172a",
                                description: "",
                                rating: 0,
                              },
                              "View course",
                            )
                          : null}
                    </div>
                  </div>
                </article>
              );
            })}
          </div>
        )}
      </section>

      <section aria-labelledby="published-courses-title">
        <h2
          id="published-courses-title"
          className="mb-5 mt-10 text-xl font-bold text-slate-800 dark:text-white"
        >
          Explore Published Courses
        </h2>
        <div className="mb-6 rounded-lg border border-slate-200 bg-white p-5 shadow-sm dark:border-slate-700 dark:bg-slate-900">
          <div className="mb-4 flex flex-col gap-4 lg:flex-row">
            <label className="relative flex min-w-0 flex-1 items-center">
              <Search
                className="pointer-events-none absolute left-4 h-5 w-5 text-slate-500"
                aria-hidden="true"
              />
              <span className="sr-only">Search courses by topic or instructor</span>
              <input
                type="search"
                value={query}
                onChange={(event) => setQuery(event.target.value)}
                placeholder="Search by topic, tool or instructor..."
                className="w-full rounded-md border border-slate-200 bg-slate-50 py-3 pl-12 pr-4 text-[15px] text-slate-800 outline-none transition focus:border-[#198754] focus:ring-2 focus:ring-[#198754]/10 dark:border-slate-700 dark:bg-slate-950 dark:text-white"
              />
            </label>
            <div className="flex gap-3">
              <label className="sr-only" htmlFor="learning-level">
                Filter by course level
              </label>
              <select
                id="learning-level"
                value={selectedLevel}
                onChange={(event) => setSelectedLevel(event.target.value)}
                className="min-w-[150px] rounded-md border border-slate-200 bg-slate-50 px-4 py-3 text-sm font-medium text-slate-800 dark:border-slate-700 dark:bg-slate-950 dark:text-white"
              >
                <option>Any level</option>
                {levels.map((level) => (
                  <option key={level}>{level}</option>
                ))}
              </select>
              <button
                type="button"
                onClick={() => setFiltersOpen((open) => !open)}
                aria-expanded={filtersOpen}
                className="inline-flex items-center gap-2 rounded-md border border-slate-200 bg-slate-50 px-4 py-3 text-sm font-medium text-slate-800 dark:border-slate-700 dark:bg-slate-950 dark:text-white"
              >
                <Filter className="h-4 w-4" aria-hidden="true" />
                Filters
              </button>
            </div>
          </div>
          {filtersOpen && (
            <div className="mb-4 flex flex-wrap items-center gap-5 rounded-md bg-slate-50 p-4 text-sm dark:bg-slate-950">
              <label className="flex items-center gap-2">
                <span className="font-medium">Price</span>
                <select
                  value={priceFilter}
                  onChange={(event) =>
                    setPriceFilter(event.target.value as "all" | "free" | "paid")
                  }
                  className="rounded-md border border-slate-200 bg-white px-3 py-2 dark:border-slate-700 dark:bg-slate-900"
                >
                  <option value="all">Any price</option>
                  <option value="free">Free</option>
                  <option value="paid">Paid</option>
                </select>
              </label>
              <label className="flex items-center gap-2">
                <span className="font-medium">Sort by</span>
                <select
                  value={sortBy}
                  onChange={(event) =>
                    setSortBy(event.target.value as "popular" | "rating" | "newest")
                  }
                  className="rounded-md border border-slate-200 bg-white px-3 py-2 dark:border-slate-700 dark:bg-slate-900"
                >
                  <option value="popular">Most popular</option>
                  <option value="rating">Highest rated</option>
                  <option value="newest">Newest</option>
                </select>
              </label>
            </div>
          )}
          <div className="flex flex-wrap gap-3">
            {["All", ...categories].map((category) => (
              <button
                key={category}
                type="button"
                onClick={() => setSelectedCategory(category)}
                aria-pressed={selectedCategory === category}
                className={`rounded-full border px-5 py-2 text-sm font-semibold transition ${
                  selectedCategory === category
                    ? "border-[#198754] bg-[#198754] text-white"
                    : "border-slate-200 bg-slate-100 text-blue-900 hover:bg-slate-200 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200"
                }`}
              >
                {category}
              </button>
            ))}
          </div>
        </div>

        {filteredCourses.length === 0 ? (
          <p className="rounded-xl border border-dashed border-slate-200 bg-white p-8 text-center text-sm text-slate-500 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-400">
            No published courses match these filters.
          </p>
        ) : (
          <div className="grid grid-cols-1 gap-6 md:grid-cols-2 xl:grid-cols-3">
            {filteredCourses.map((course) => {
              const enrollment = enrollmentByCourse.get(course.id);
              const status = enrollment?.status.toLowerCase();
              const isBusy = enrollingCourseId === course.id;
              return (
                <article
                  key={course.id}
                  className="group flex flex-col overflow-hidden rounded-xl border border-slate-100 bg-white shadow-md transition duration-200 hover:-translate-y-1 hover:shadow-lg dark:border-slate-700 dark:bg-slate-900"
                >
                  <div className="relative aspect-video w-full bg-gradient-to-br from-slate-950 to-blue-900">
                    <CourseArtwork course={course} className="h-full w-full opacity-90" />
                    <span className="absolute bottom-3 left-3 z-10 rounded bg-[#198754] px-2.5 py-1 text-[11px] font-semibold text-white">
                      {course.level}
                    </span>
                    <button
                      type="button"
                      onClick={() => toggleBookmark(course)}
                      aria-label={
                        isBookmarked(course) ? "Remove course bookmark" : "Bookmark course"
                      }
                      aria-pressed={isBookmarked(course)}
                      className="absolute right-3 top-3 z-10 grid h-[30px] w-[30px] place-items-center rounded-full border border-[#198754] bg-black/30 text-white backdrop-blur transition hover:bg-black/50"
                    >
                      {isBookmarked(course) ? (
                        <BookmarkCheck className="h-4 w-4" aria-hidden="true" />
                      ) : (
                        <Bookmark className="h-4 w-4" aria-hidden="true" />
                      )}
                    </button>
                  </div>
                  <div className="flex flex-1 flex-col justify-between p-5">
                    <div>
                      <div className="mb-1 flex items-start justify-between gap-2">
                        <h3 className="line-clamp-2 text-lg font-bold leading-tight text-blue-950 dark:text-white">
                          {course.title}
                        </h3>
                        <span className="shrink-0 rounded bg-emerald-50 px-2 py-1 text-[11px] font-semibold text-emerald-700 dark:bg-emerald-950 dark:text-emerald-300">
                          {course.category}
                        </span>
                      </div>
                      <p className="mb-4 text-[13px] text-slate-500 dark:text-slate-400">
                        Instructor: {course.instructor || "Course instructor"}
                      </p>
                    </div>

                    <div className="mb-5 flex flex-wrap items-center gap-x-3 gap-y-2 text-xs font-medium text-slate-500 dark:text-slate-400">
                      <span className="inline-flex items-center gap-1">
                        <Users className="h-3.5 w-3.5" aria-hidden="true" />
                        {course.students ?? "—"}
                      </span>
                      <span className="inline-flex items-center gap-1">
                        <Play className="h-3.5 w-3.5" aria-hidden="true" />
                        {course.lessons === null
                          ? "Lessons unavailable"
                          : `${course.lessons} Lessons`}
                      </span>
                      <span className="inline-flex items-center gap-1">
                        <Clock3 className="h-3.5 w-3.5" aria-hidden="true" />
                        {course.duration || "Time unavailable"}
                      </span>
                    </div>
                    <div className="mt-auto flex items-center justify-between gap-3 border-t border-slate-100 pt-4 dark:border-slate-700">
                      <span className="font-bold text-slate-900 dark:text-white">
                        {course.price || "Free"}
                      </span>
                      {enrollment && status !== "expired" ? (
                        renderStudyLink(
                          course,
                          status === "completed" ? "Review course" : "Continue learning",
                          "learning-view-button",
                        )
                      ) : status === "expired" ? (
                        <button
                          type="button"
                          disabled={isBusy}
                          onClick={() => onEnroll(course)}
                          className="learning-view-button disabled:cursor-wait disabled:opacity-60"
                        >
                          {isBusy ? "Enrolling..." : "Restart course"}
                        </button>
                      ) : (
                        <div className="flex items-center gap-2">
                          {renderDetailsLink(course, "View course")}
                          <button
                            type="button"
                            disabled={isBusy}
                            onClick={() => onEnroll(course)}
                            className="learning-view-button disabled:cursor-wait disabled:opacity-60"
                          >
                            {isBusy ? "Enrolling..." : "Enroll"}
                          </button>
                        </div>
                      )}
                    </div>
                  </div>
                </article>
              );
            })}
          </div>
        )}
      </section>
    </div>
  );
}
