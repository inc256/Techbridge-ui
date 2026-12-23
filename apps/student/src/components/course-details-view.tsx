import {
  Award,
  Clock,
  Users,
  Star,
  Check,
  ChevronRight,
  Globe,
  Download,
  Bookmark,
  BookmarkCheck,
} from "lucide-react";
import { useEffect, useState, type ReactNode } from "react";
import { CourseThumb } from "./course-thumb";
import { jsPDF } from "jspdf";
import {
  getPaymentStatus,
  initiatePayment,
  getLocalWishlistCourses,
  toggleLocalWishlist,
  type Course,
  type CourseInstructor,
  type CourseRatingSummary,
} from "../lib/api";

type CourseLesson = { id?: string | number; title: string; duration?: string };
export type CourseDetailsViewModule = {
  id?: string | number;
  title: string;
  duration?: string;
  lessons?: CourseLesson[];
};
type CourseModule = CourseDetailsViewModule;
export type CourseDetailsViewCourse = {
  id: string;
  slug: string;
  title: string;
  instructor: string;
  instructorTitle: string;
  category: string;
  level?: Course["level"];
  duration: string;
  students: number;
  rating: number;
  reviews: number;
  certificate: boolean;
  price: string;
  image: string;
  thumbnail?: string | null;
  color: string;
  description: string;
  modules: number;
  lessons: number;
  language?: string;
  instructorBio?: string;
  instructorAvatar?: string | null;
  learningOutcomes?: string[];
  requirements?: string[];
  subtitles?: number;
  introVideoUrl?: string;
  raw?: Record<string, any>;
};

export type CourseDetailsViewApi = {
  getCourseModules: (courseId: string) => Promise<CourseModule[]>;
  getCourseInstructor: (courseId: string) => Promise<CourseInstructor>;
  getCourseRating: (courseId: string) => Promise<CourseRatingSummary>;
  submitCourseRating: (
    courseId: string,
    rating: number,
    note?: string,
  ) => Promise<CourseRatingSummary>;
  isEnrolled: (courseId: string) => Promise<boolean>;
  enroll: (courseId: string) => Promise<void>;
};

export function CourseDetailsView({
  course,
  modules: initialModules,
  curriculumError: initialCurriculumError,
  instructor: initialInstructor,
  instructorError: initialInstructorError,
  ratingSummary: initialRatingSummary,
  ratingError: initialRatingError,
  api,
  backLink,
  studyLink,
}: {
  course: CourseDetailsViewCourse;
  modules: CourseModule[];
  curriculumError: string | null;
  instructor: CourseInstructor | null;
  instructorError: string | null;
  ratingSummary: CourseRatingSummary | null;
  ratingError: string | null;
  api: CourseDetailsViewApi;
  backLink: ReactNode;
  studyLink: ReactNode;
}) {
  const [modules, setModules] = useState<CourseModule[]>(initialModules);
  const [curriculumError, setCurriculumError] = useState<string | null>(initialCurriculumError);
  const [loadingCurriculum, setLoadingCurriculum] = useState(false);
  const [instructor, setInstructor] = useState<CourseInstructor | null>(initialInstructor);
  const [instructorError, setInstructorError] = useState<string | null>(initialInstructorError);
  const [loadingInstructor, setLoadingInstructor] = useState(false);
  const [ratingSummary, setRatingSummary] = useState<CourseRatingSummary | null>(
    initialRatingSummary,
  );
  const [ratingError, setRatingError] = useState<string | null>(initialRatingError);
  const [loadingRating, setLoadingRating] = useState(false);
  const [selectedRating, setSelectedRating] = useState(initialRatingSummary?.my_rating ?? 0);
  const [ratingNote, setRatingNote] = useState(initialRatingSummary?.my_note ?? "");
  const [savingRating, setSavingRating] = useState(false);
  const [ratingSaved, setRatingSaved] = useState(false);
  const [enrolled, setEnrolled] = useState(false);
  const [checkingEnrollment, setCheckingEnrollment] = useState(true);
  const [enrolling, setEnrolling] = useState(false);
  const [enrollmentError, setEnrollmentError] = useState<string | null>(null);
  const [enrollmentMessage, setEnrollmentMessage] = useState<string | null>(null);
  const [checkoutOpen, setCheckoutOpen] = useState(false);
  const [paymentMethod, setPaymentMethod] = useState<"mobile_money" | "card">("mobile_money");
  const [phoneNumber, setPhoneNumber] = useState("");
  const [payerEmail, setPayerEmail] = useState("");
  const [paymentReference, setPaymentReference] = useState<string | null>(null);
  const [paymentStatus, setPaymentStatus] = useState<string | null>(null);
  const [paymentError, setPaymentError] = useState<string | null>(null);
  const [paymentLoading, setPaymentLoading] = useState(false);
  const [isBookmarked, setIsBookmarked] = useState(() =>
    getLocalWishlistCourses().some((item) => item.slug === course.slug),
  );
  const [bookmarking, setBookmarking] = useState(false);
  const [bookmarkError, setBookmarkError] = useState<string | null>(null);
  const raw = (course.raw ?? {}) as Record<string, any>;
  const courseAmount = Number(raw.price ?? 0);
  const isPaidCourse = Number.isFinite(courseAmount) && courseAmount > 0;

  useEffect(() => {
    setModules(initialModules);
    setCurriculumError(initialCurriculumError);
    setInstructor(initialInstructor);
    setInstructorError(initialInstructorError);
    setRatingSummary(initialRatingSummary);
    setRatingError(initialRatingError);
    setSelectedRating(initialRatingSummary?.my_rating ?? 0);
    setRatingNote(initialRatingSummary?.my_note ?? "");
    setIsBookmarked(getLocalWishlistCourses().some((item) => item.slug === course.slug));
  }, [
    course.id,
    initialModules,
    initialCurriculumError,
    initialInstructor,
    initialInstructorError,
    initialRatingSummary,
    initialRatingError,
    course.slug,
  ]);

  useEffect(() => {
    let active = true;
    api
      .isEnrolled(course.id)
      .then((isEnrolled) => {
        if (active) setEnrolled(isEnrolled);
      })
      .catch((cause: unknown) => {
        if (active)
          setEnrollmentError(
            cause instanceof Error ? cause.message : "Could not check your enrollment.",
          );
      })
      .finally(() => {
        if (active) setCheckingEnrollment(false);
      });
    return () => {
      active = false;
    };
  }, [api, course.id]);

  const getYoutubeId = (url: string | undefined) => {
    if (!url) return null;
    const match = url.match(
      /(?:youtu\.be\/|youtube\.com\/(?:watch\?v=|embed\/|v\/|shorts\/))([A-Za-z0-9_-]{11})/,
    );
    return match ? match[1] : null;
  };

  const youtubeId = getYoutubeId(
    course.introVideoUrl ?? raw?.intro_video_url ?? raw?.video_url ?? raw?.youtube_url,
  );

  async function handleBookmark() {
    setBookmarking(true);
    setBookmarkError(null);
    try {
      const nextBookmarked = toggleLocalWishlist(course);
      setIsBookmarked(nextBookmarked);
    } catch (error) {
      setBookmarkError(
        error instanceof Error ? error.message : "Unable to update bookmarks right now.",
      );
    } finally {
      setBookmarking(false);
    }
  }

  async function retryRatings() {
    setLoadingRating(true);
    setRatingError(null);
    try {
      const summary = await api.getCourseRating(course.id);
      setRatingSummary(summary);
      setSelectedRating(summary.my_rating ?? 0);
      setRatingNote(summary.my_note ?? "");
    } catch (error) {
      console.error("Failed to reload course ratings:", error);
      setRatingError(error instanceof Error ? error.message : "Could not load course ratings.");
    } finally {
      setLoadingRating(false);
    }
  }

  async function saveCourseRating() {
    if (!selectedRating || savingRating) return;
    setSavingRating(true);
    setRatingError(null);
    setRatingSaved(false);
    try {
      const summary = await api.submitCourseRating(course.id, selectedRating, ratingNote);
      setRatingSummary(summary);
      setSelectedRating(summary.my_rating ?? selectedRating);
      setRatingNote(summary.my_note ?? "");
      setRatingSaved(true);
    } catch (error) {
      setRatingError(error instanceof Error ? error.message : "Could not save your rating.");
    } finally {
      setSavingRating(false);
    }
  }

  async function retryCurriculum() {
    setLoadingCurriculum(true);
    setCurriculumError(null);
    try {
      setModules(await api.getCourseModules(course.id));
    } catch (error) {
      console.error("Failed to reload course curriculum:", error);
      setCurriculumError(
        error instanceof Error ? error.message : "Could not load the course curriculum.",
      );
    } finally {
      setLoadingCurriculum(false);
    }
  }

  async function retryInstructor() {
    setLoadingInstructor(true);
    setInstructorError(null);
    try {
      setInstructor(await api.getCourseInstructor(course.id));
    } catch (error) {
      console.error("Failed to reload course instructor:", error);
      setInstructorError(
        error instanceof Error ? error.message : "Could not load instructor details.",
      );
    } finally {
      setLoadingInstructor(false);
    }
  }

  function downloadSyllabus() {
    const pdf = new jsPDF();
    const margin = 18;
    const lineWidth = 174;
    let y = 20;
    const write = (text: string, size = 11, gap = 6) => {
      pdf.setFontSize(size);
      const lines = pdf.splitTextToSize(text, lineWidth);
      pdf.text(lines, margin, y);
      y += lines.length * (size * 0.45) + gap;
      if (y > 275) {
        pdf.addPage();
        y = 20;
      }
    };

    write(course.title, 20, 10);
    write(course.description || "Course syllabus", 11, 10);
    courseDetails.forEach(({ l, v }) => write(`${l}: ${v}`, 10, 4));
    if (course.learningOutcomes?.length) {
      write("Outcomes", 14, 6);
      course.learningOutcomes.forEach((outcome: string) => write(`• ${outcome}`, 10, 3));
    }
    if (course.requirements?.length) {
      write("Requirements", 14, 6);
      course.requirements.forEach((requirement: string) => write(`• ${requirement}`, 10, 3));
    }
    write("Course curriculum", 14, 6);
    if (modules.length) {
      modules.forEach((module, index) => {
        write(`Module ${index + 1}: ${module.title}`, 12, 4);
        (module.lessons ?? []).forEach((lesson) =>
          write(`• ${lesson.title}${lesson.duration ? ` (${lesson.duration})` : ""}`, 10, 3),
        );
      });
    } else {
      write("No modules or lessons have been added yet.", 10, 3);
    }
    pdf.save(`${course.slug}-syllabus.pdf`);
  }

  async function handleAccessCourse() {
    if (enrolled) return;
    if (isPaidCourse) {
      setPaymentError(null);
      setPaymentReference(null);
      setPaymentStatus(null);
      setCheckoutOpen(true);
      return;
    }
    setEnrolling(true);
    setEnrollmentError(null);
    setEnrollmentMessage(null);
    try {
      await api.enroll(course.id);
      setEnrolled(true);
      setEnrollmentMessage("Enrollment saved. You can start learning now.");
    } catch (error) {
      setEnrollmentError(
        error instanceof Error ? error.message : "Unable to enroll in this course.",
      );
    } finally {
      setEnrolling(false);
    }
  }

  async function startPayment() {
    setPaymentLoading(true);
    setPaymentError(null);
    try {
      const result = await initiatePayment("makypay", {
        course_id: course.id,
        method: paymentMethod,
        ...(paymentMethod === "mobile_money"
          ? { phone_number: phoneNumber.trim() }
          : { email: payerEmail.trim() }),
      });
      const payment = result?.payment;
      if (typeof payment?.reference !== "string") {
        throw new Error("The payment service did not return a payment reference.");
      }
      if (typeof result.redirect_url === "string" && result.redirect_url) {
        window.location.assign(result.redirect_url);
        return;
      }
      setPaymentReference(payment.reference);
      setPaymentStatus(String(payment.status ?? "pending"));
    } catch (cause) {
      setPaymentError(
        cause instanceof Error ? cause.message : "Could not start the course payment.",
      );
    } finally {
      setPaymentLoading(false);
    }
  }

  async function checkPaymentStatus() {
    if (!paymentReference) return;
    setPaymentLoading(true);
    setPaymentError(null);
    try {
      const result = await getPaymentStatus(paymentReference);
      const status = String(result?.payment?.status ?? "pending");
      setPaymentStatus(status);
      if (status === "completed") {
        setEnrolled(true);
        setCheckoutOpen(false);
        setEnrollmentMessage("Payment confirmed. You can start learning now.");
      }
    } catch (cause) {
      setPaymentError(cause instanceof Error ? cause.message : "Could not check payment status.");
    } finally {
      setPaymentLoading(false);
    }
  }

  const courseDetails = [
    course.level ? { l: "Skill level", v: course.level } : null,
    course.duration ? { l: "Total duration", v: course.duration } : null,
    course.lessons > 0 ? { l: "Lessons", v: `${course.lessons}` } : null,
    course.certificate ? { l: "Certificate", v: "Included" } : null,
    course.language ? { l: "Language", v: course.language } : null,
  ].filter(Boolean) as Array<{ l: string; v: string }>;

  const rawInstructor = (raw.instructor ?? raw.tutor) as Record<string, unknown> | undefined;
  const profileName =
    instructor?.full_name?.trim() ||
    instructor?.name?.trim() ||
    [instructor?.first_name, instructor?.second_name].filter(Boolean).join(" ") ||
    (typeof rawInstructor?.full_name === "string" ? rawInstructor.full_name.trim() : "") ||
    (typeof rawInstructor?.name === "string" ? rawInstructor.name.trim() : "");
  const instructorName =
    profileName || (course.instructor !== "Instructor" ? course.instructor : "");
  const instructorTitle =
    instructor?.headline ||
    (typeof rawInstructor?.headline === "string" ? rawInstructor.headline.trim() : "") ||
    (course.instructorTitle !== "Course instructor" ? course.instructorTitle : "");
  const instructorBioText =
    [
      instructor?.bio,
      rawInstructor?.bio,
      course.instructorBio,
      raw?.instructor_bio,
      raw?.instructor_description,
    ]
      .find((value): value is string => typeof value === "string" && value.trim().length > 0)
      ?.trim() ?? "";
  const instructorAvatar =
    [
      instructor?.avatar,
      instructor?.avatar_url,
      instructor?.profile_picture,
      typeof rawInstructor?.avatar === "string" ? rawInstructor.avatar : undefined,
      typeof rawInstructor?.avatar_url === "string" ? rawInstructor.avatar_url : undefined,
      typeof rawInstructor?.profile_picture === "string"
        ? rawInstructor.profile_picture
        : undefined,
      course.instructorAvatar,
    ]
      .find((value): value is string => typeof value === "string" && value.trim().length > 0)
      ?.trim() ?? null;
  const instructorCountry = instructor?.country?.trim() || "";
  const rawInstructorWebsite =
    typeof instructor?.socials?.website === "string" ? instructor.socials.website.trim() : "";
  const instructorWebsite = (() => {
    if (!rawInstructorWebsite) return "";
    try {
      const website = new URL(
        /^https?:\/\//i.test(rawInstructorWebsite)
          ? rawInstructorWebsite
          : `https://${rawInstructorWebsite}`,
      );
      return website.protocol === "http:" || website.protocol === "https:" ? website.href : "";
    } catch (error) {
      console.warn("Ignoring invalid instructor website URL:", error);
      return "";
    }
  })();
  const accessLabel = raw?.access_label ?? raw?.access_type ?? raw?.access;
  const averageRating = ratingSummary?.avg_rating ?? course.rating;
  const totalRatings = ratingSummary?.total_reviews ?? course.reviews;
  const hasCourseStats = Boolean(
    averageRating > 0 ||
    course.students > 0 ||
    course.duration ||
    course.language ||
    course.subtitles,
  );
  const courseOutcomes = course.learningOutcomes ?? [];
  const courseRequirements = course.requirements ?? [];
  const hasCurriculum = modules.length > 0;
  const curriculumLessonCount = modules.reduce(
    (total, module) => total + (Array.isArray(module.lessons) ? module.lessons.length : 0),
    0,
  );
  const curriculumDurationMinutes = modules.reduce(
    (total, module) =>
      total +
      (module.lessons ?? []).reduce((sum, lesson) => {
        const match = String(lesson.duration ?? "").match(/(\d+)\s*(h|m)/i);
        return sum + (match ? Number(match[1]) * (match[2].toLowerCase() === "h" ? 60 : 1) : 0);
      }, 0),
    0,
  );
  const curriculumDuration =
    curriculumDurationMinutes >= 60
      ? `${Math.floor(curriculumDurationMinutes / 60)}h${curriculumDurationMinutes % 60 ? ` ${curriculumDurationMinutes % 60}m` : ""}`
      : curriculumDurationMinutes
        ? `${curriculumDurationMinutes} min`
        : course.duration;
  return (
    <div className="space-y-8">
      <nav className="text-xs text-muted-foreground">
        {backLink} / <span>{course.category}</span> /{" "}
        <span className="text-foreground">{course.title}</span>
      </nav>

      <div className="grid gap-8 lg:grid-cols-[1.6fr_1fr]">
        <div>
          <div className="overflow-hidden rounded-3xl bg-black">
            {youtubeId ? (
              <iframe
                className="h-full w-full min-h-[240px]"
                src={`https://www.youtube.com/embed/${youtubeId}`}
                title={course.title}
                allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
                allowFullScreen
              />
            ) : (
              <CourseThumb
                variant={course.image}
                color={course.color}
                thumbnail={course.thumbnail}
                title={course.title}
              />
            )}
          </div>
          <div className="mt-6 flex flex-wrap items-center gap-2">
            <span className="rounded-full bg-primary/10 px-3 py-1 text-xs font-semibold text-primary">
              {course.category}
            </span>
            {course.level ? (
              <span className="rounded-full border border-border px-3 py-1 text-xs font-medium">
                {course.level}
              </span>
            ) : null}
            {course.certificate && (
              <span className="rounded-full bg-[var(--gold)]/15 px-3 py-1 text-xs font-medium text-[var(--gold)]">
                <Award className="mr-1 inline h-3 w-3" />
                Certificate
              </span>
            )}
          </div>
          <h1 className="mt-4 text-[36px] font-semibold leading-tight tracking-tight">
            {course.title}
          </h1>
          <p className="mt-3 text-[15px] leading-relaxed text-muted-foreground">
            {course.description}
          </p>

          {hasCourseStats && (
            <div className="mt-6 flex flex-wrap items-center gap-x-6 gap-y-3 text-sm text-muted-foreground">
              {averageRating > 0 && (
                <span className="inline-flex items-center gap-1.5">
                  <Star className="h-4 w-4 fill-[var(--gold)] text-[var(--gold)]" />{" "}
                  <span className="text-foreground font-semibold">{averageRating.toFixed(1)}</span>{" "}
                  ({totalRatings.toLocaleString()} ratings)
                </span>
              )}
              {course.students > 0 && (
                <span className="inline-flex items-center gap-1.5">
                  <Users className="h-4 w-4" /> {course.students.toLocaleString()} students
                </span>
              )}
              {course.duration && (
                <span className="inline-flex items-center gap-1.5">
                  <Clock className="h-4 w-4" /> {course.duration}
                </span>
              )}
              {(course.language || course.subtitles) && (
                <span className="inline-flex items-center gap-1.5">
                  <Globe className="h-4 w-4" />
                  {course.language ? ` ${course.language}` : ""}
                  {course.subtitles ? ` + ${course.subtitles} subtitles` : ""}
                </span>
              )}
            </div>
          )}

          <section className="mt-8" aria-label="Course ratings and reviews">
            <h2 className="text-xl font-semibold">Ratings &amp; reviews</h2>
            {loadingRating ? (
              <p className="mt-3 text-sm text-muted-foreground">Loading course ratings...</p>
            ) : ratingError && !ratingSummary ? (
              <div
                role="alert"
                className="mt-3 rounded-xl border border-destructive/30 bg-destructive/5 p-4 text-sm"
              >
                <p className="text-destructive">{ratingError}</p>
                <button
                  type="button"
                  onClick={() => void retryRatings()}
                  className="mt-3 font-medium text-foreground underline underline-offset-4"
                >
                  Try again
                </button>
              </div>
            ) : (
              <>
                <div className="mt-3 flex flex-wrap items-center gap-4 rounded-xl border border-border bg-secondary/30 p-5">
                  <div className="flex items-center gap-2 text-2xl font-bold text-primary">
                    {averageRating.toFixed(1)}
                    <Star className="h-5 w-5 fill-current" aria-hidden="true" />
                  </div>
                  <div>
                    <p className="text-sm font-semibold">Course rating</p>
                    <p className="mt-1 text-xs text-muted-foreground">
                      {totalRatings.toLocaleString()} student rating{totalRatings === 1 ? "" : "s"}
                    </p>
                  </div>
                </div>
                {ratingSummary?.can_rate ? (
                  <div className="mt-4 rounded-xl border border-border bg-card p-5">
                    <p className="text-sm font-semibold">
                      {ratingSummary.my_rating ? "Update your rating" : "Rate this course"}
                    </p>
                    <div
                      className="mt-3 flex items-center gap-2"
                      role="group"
                      aria-label="Rate this course from 1 to 5 stars"
                    >
                      {[1, 2, 3, 4, 5].map((value) => (
                        <button
                          key={value}
                          type="button"
                          aria-label={`${value} star${value === 1 ? "" : "s"}`}
                          aria-pressed={selectedRating === value}
                          disabled={savingRating}
                          onClick={() => {
                            setSelectedRating(value);
                            setRatingSaved(false);
                          }}
                          className="rounded p-1 text-[var(--gold)] transition hover:scale-110 disabled:cursor-wait disabled:opacity-50"
                        >
                          <Star
                            className={`h-7 w-7 ${value <= selectedRating ? "fill-current" : ""}`}
                            aria-hidden="true"
                          />
                        </button>
                      ))}
                    </div>
                    <label className="mt-4 block">
                      <span className="text-sm font-medium">Note (optional)</span>
                      <textarea
                        value={ratingNote}
                        onChange={(event) => {
                          setRatingNote(event.target.value);
                          setRatingSaved(false);
                        }}
                        maxLength={1000}
                        rows={3}
                        placeholder="Share a note about your learning experience."
                        className="mt-2 w-full resize-y rounded-lg border border-border bg-background p-3 text-sm text-foreground outline-none focus:ring-2 focus:ring-primary/20"
                      />
                      <span className="mt-1 block text-right text-xs text-muted-foreground">
                        {ratingNote.length}/1000
                      </span>
                    </label>
                    {selectedRating > 0 && (
                      <p className="mt-2 text-xs text-muted-foreground">
                        Your rating: {selectedRating} out of 5
                      </p>
                    )}
                    <button
                      type="button"
                      onClick={() => void saveCourseRating()}
                      disabled={!selectedRating || savingRating}
                      className="mt-3 rounded-lg bg-primary px-4 py-2 text-sm font-semibold text-primary-foreground disabled:cursor-not-allowed disabled:opacity-50"
                    >
                      {savingRating ? "Saving..." : "Save rating"}
                    </button>
                    {ratingError && (
                      <p role="alert" className="mt-3 text-sm text-red-600">
                        {ratingError}
                      </p>
                    )}
                    {ratingSaved && (
                      <p role="status" className="mt-3 text-sm text-green-700">
                        Your rating was saved.
                      </p>
                    )}
                  </div>
                ) : (
                  <p className="mt-4 text-sm text-muted-foreground">
                    Only enrolled students can rate this course.
                  </p>
                )}
                {ratingSummary?.notes?.length ? (
                  <div className="mt-5 space-y-3">
                    {(ratingSummary.notes ?? []).map((entry, index) => (
                      <article
                        key={`${entry.created_at}-${index}`}
                        className="rounded-xl border border-border bg-card p-4"
                      >
                        <div className="flex items-center justify-between gap-3">
                          <p className="text-sm font-semibold text-[var(--gold)]">
                            {entry.rating} out of 5 stars
                          </p>
                          <time
                            dateTime={entry.created_at}
                            className="text-xs text-muted-foreground"
                          >
                            {new Date(entry.created_at).toLocaleDateString()}
                          </time>
                        </div>
                        {entry.note && (
                          <p className="mt-2 whitespace-pre-wrap text-sm leading-6 text-foreground/80">
                            {entry.note}
                          </p>
                        )}
                      </article>
                    ))}
                  </div>
                ) : (
                  <p className="mt-4 text-sm text-muted-foreground">No written reviews yet.</p>
                )}
                {ratingError && ratingSummary && (
                  <p role="alert" className="mt-3 text-sm text-destructive">
                    {ratingError}
                  </p>
                )}
              </>
            )}
          </section>

          <section className="mt-10 card-surface p-6">
            <h3 className="text-[18px] font-semibold">Outcomes &amp; Requirements</h3>
            <div className="mt-5 grid gap-6 md:grid-cols-2">
              <div>
                <h4 className="text-sm font-semibold text-foreground">What you will learn</h4>
                {courseOutcomes.length > 0 ? (
                  <ul className="mt-3 space-y-3">
                    {courseOutcomes.map((outcome, index) => (
                      <li
                        key={`${outcome}-${index}`}
                        className="flex gap-2.5 text-sm text-muted-foreground"
                      >
                        <Check className="mt-0.5 h-4 w-4 shrink-0 text-primary" />
                        <span>{outcome}</span>
                      </li>
                    ))}
                  </ul>
                ) : (
                  <p className="mt-3 text-sm text-muted-foreground">
                    No outcomes have been added yet.
                  </p>
                )}
              </div>
              <div>
                <h4 className="text-sm font-semibold text-foreground">Requirements</h4>
                {courseRequirements.length > 0 ? (
                  <ul className="mt-3 space-y-3">
                    {courseRequirements.map((requirement, index) => (
                      <li
                        key={`${requirement}-${index}`}
                        className="flex gap-2.5 text-sm text-muted-foreground"
                      >
                        <Check className="mt-0.5 h-4 w-4 shrink-0 text-primary" />
                        <span>{requirement}</span>
                      </li>
                    ))}
                  </ul>
                ) : (
                  <p className="mt-3 text-sm text-muted-foreground">
                    No prerequisites are required.
                  </p>
                )}
              </div>
            </div>
          </section>

          <section className="mt-8 card-surface p-6">
            <h3 className="text-[18px] font-semibold">Your instructor</h3>
            {instructor ||
            (!instructorError &&
              (instructorName || instructorTitle || instructorBioText || instructorAvatar)) ? (
              <div className="mt-4 flex gap-4">
                {(instructorAvatar || instructorName) && (
                  <div className="grid h-14 w-14 shrink-0 place-items-center overflow-hidden rounded-full bg-primary/10 text-primary text-lg font-semibold">
                    {instructorAvatar ? (
                      <img
                        src={instructorAvatar}
                        alt={instructorName || "Instructor"}
                        className="h-full w-full object-cover"
                      />
                    ) : (
                      instructorName
                        .split(" ")
                        .map((name: string) => name[0])
                        .join("")
                    )}
                  </div>
                )}
                <div>
                  {instructorName && (
                    <div className="text-[15px] font-semibold">{instructorName}</div>
                  )}
                  {instructorTitle && (
                    <div className="text-sm text-muted-foreground">{instructorTitle}</div>
                  )}
                  {instructorCountry && (
                    <div className="mt-1 text-sm text-muted-foreground">{instructorCountry}</div>
                  )}
                  {instructorWebsite && (
                    <a
                      href={instructorWebsite}
                      target="_blank"
                      rel="noreferrer"
                      className="mt-1 inline-block text-sm font-medium text-primary hover:underline"
                    >
                      Instructor website
                    </a>
                  )}
                  {instructorBioText ? (
                    <div className="mt-3">
                      <h4 className="text-sm font-medium">About the instructor</h4>
                      <p className="mt-1 whitespace-pre-line text-sm leading-relaxed text-muted-foreground">
                        {instructorBioText}
                      </p>
                    </div>
                  ) : (
                    <p className="mt-3 text-sm text-muted-foreground">
                      This instructor has not added a bio yet.
                    </p>
                  )}
                </div>
              </div>
            ) : loadingInstructor ? (
              <p className="mt-4 text-sm text-muted-foreground">Loading instructor details...</p>
            ) : instructorError ? (
              <div
                role="alert"
                className="mt-4 rounded-xl border border-destructive/30 bg-destructive/5 p-4 text-sm"
              >
                <p className="text-destructive">{instructorError}</p>
                <button
                  type="button"
                  onClick={() => void retryInstructor()}
                  className="mt-3 font-medium text-foreground underline underline-offset-4"
                >
                  Try again
                </button>
              </div>
            ) : (
              <p className="mt-4 text-sm text-muted-foreground">
                Instructor details are not available yet.
              </p>
            )}

            <div className="mt-6 border-t border-border pt-6">
              <div className="flex flex-wrap items-end justify-between gap-2">
                <h4 className="text-base font-semibold">Course curriculum</h4>
                {hasCurriculum && (
                  <div className="text-xs text-muted-foreground">
                    {modules.length} module{modules.length === 1 ? "" : "s"} ·{" "}
                    {curriculumLessonCount} lessons
                    {curriculumDuration ? ` · ${curriculumDuration}` : ""}
                  </div>
                )}
              </div>
              {loadingCurriculum ? (
                <p className="mt-3 text-sm text-muted-foreground">Loading course curriculum...</p>
              ) : curriculumError ? (
                <div
                  role="alert"
                  className="mt-3 rounded-xl border border-destructive/30 bg-destructive/5 p-4 text-sm"
                >
                  <p className="text-destructive">{curriculumError}</p>
                  <button
                    type="button"
                    onClick={() => void retryCurriculum()}
                    className="mt-3 font-medium text-foreground underline underline-offset-4"
                  >
                    Try again
                  </button>
                </div>
              ) : hasCurriculum ? (
                <div className="mt-4 space-y-3">
                  {modules.map((module, moduleIndex) => (
                    <div
                      key={module.id ?? moduleIndex}
                      className="rounded-xl border border-border p-4"
                    >
                      <div className="flex items-center justify-between gap-3">
                        <div className="text-sm font-medium">
                          Module {moduleIndex + 1}: {module.title}
                        </div>
                        <span className="text-xs text-muted-foreground">
                          {module.lessons?.length ?? 0} lessons
                          {module.duration ? ` · ${module.duration}` : ""}
                        </span>
                      </div>
                      {module.lessons?.length ? (
                        <ul className="mt-4 space-y-2 text-sm text-muted-foreground">
                          {module.lessons.map((lesson, lessonIndex) => (
                            <li
                              key={lesson.id ?? `${module.id}-${lessonIndex}`}
                              className="flex items-center justify-between gap-3"
                            >
                              <span>{lesson.title}</span>
                              {lesson.duration && <span>{lesson.duration}</span>}
                            </li>
                          ))}
                        </ul>
                      ) : (
                        <p className="mt-3 text-sm text-muted-foreground">
                          No lessons have been added to this module yet.
                        </p>
                      )}
                    </div>
                  ))}
                </div>
              ) : (
                <p className="mt-3 text-sm text-muted-foreground">
                  No modules or lessons have been added to this course yet.
                </p>
              )}
            </div>
          </section>
        </div>

        {/* Sidebar */}
        <aside>
          <div className="sticky top-24 card-surface p-6">
            <div className="text-[28px] font-semibold tracking-tight">
              {course.price || "Price unavailable"}
            </div>
            {accessLabel ? (
              <div className="text-xs text-muted-foreground">{accessLabel}</div>
            ) : null}
            {enrolled ? (
              studyLink
            ) : (
              <button
                type="button"
                onClick={() => void handleAccessCourse()}
                disabled={enrolling || checkingEnrollment}
                className="mt-5 flex w-full items-center justify-center gap-2 rounded-[14px] bg-primary px-4 py-3 text-sm font-semibold text-primary-foreground hover:bg-primary/90 transition-colors disabled:cursor-wait disabled:opacity-60"
              >
                {(enrolling || checkingEnrollment) && (
                  <span className="skeleton h-4 w-16 rounded" aria-hidden="true" />
                )}
                {checkingEnrollment
                  ? "Checking..."
                  : enrolling
                    ? "Processing..."
                    : isPaidCourse
                      ? "Buy course"
                      : "Enroll and start"}
              </button>
            )}
            {enrollmentError && <p className="mt-3 text-xs text-destructive">{enrollmentError}</p>}
            {enrollmentMessage && (
              <p role="status" className="mt-3 text-xs text-emerald-700 dark:text-emerald-300">
                {enrollmentMessage}
              </p>
            )}
            <button
              type="button"
              onClick={() => void handleBookmark()}
              disabled={bookmarking}
              aria-pressed={isBookmarked}
              className="mt-2 flex w-full items-center justify-center gap-2 rounded-[14px] border border-border px-4 py-3 text-sm font-medium transition-colors hover:bg-secondary disabled:cursor-wait disabled:opacity-60"
            >
              {isBookmarked ? (
                <BookmarkCheck className="h-4 w-4" aria-hidden="true" />
              ) : (
                <Bookmark className="h-4 w-4" aria-hidden="true" />
              )}
              {bookmarking
                ? "Updating..."
                : isBookmarked
                  ? "Remove from bookmarks"
                  : "Add to bookmarks"}
            </button>
            {bookmarkError && (
              <p role="alert" className="mt-2 text-xs text-destructive">
                {bookmarkError}
              </p>
            )}
            <div className="mt-6 space-y-3 text-sm">
              {courseDetails.map((r) => (
                <div
                  key={r.l}
                  className="flex items-center justify-between border-b border-border pb-2.5 last:border-0"
                >
                  <span className="text-muted-foreground">{r.l}</span>
                  <span className="font-medium">{r.v}</span>
                </div>
              ))}
            </div>
            <button
              type="button"
              onClick={downloadSyllabus}
              disabled={loadingCurriculum || Boolean(curriculumError)}
              className="mt-4 inline-flex w-full items-center justify-center gap-2 text-xs font-medium text-muted-foreground hover:text-foreground disabled:cursor-not-allowed disabled:opacity-50"
            >
              <Download className="h-3.5 w-3.5" /> Download syllabus (PDF)
            </button>
          </div>
        </aside>
      </div>
      {checkoutOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4">
          <section
            role="dialog"
            aria-modal="true"
            aria-labelledby="course-checkout-title"
            className="w-full max-w-lg space-y-5 rounded-2xl border border-border bg-card p-5 shadow-xl sm:p-7"
          >
            <div>
              <h2 id="course-checkout-title" className="text-xl font-semibold">
                Buy {course.title}
              </h2>
              <p className="mt-1 text-sm text-muted-foreground">
                Course price: {course.price}. MakyPay’s collection fee is added to the customer
                charge.
              </p>
            </div>

            {paymentError && (
              <p
                role="alert"
                className="rounded-xl border border-destructive/20 bg-destructive/5 p-3 text-sm text-destructive"
              >
                {paymentError}
              </p>
            )}

            {paymentReference ? (
              <div className="space-y-3">
                <p role="status" className="text-sm">
                  Payment status: <strong className="capitalize">{paymentStatus}</strong>
                </p>
                {paymentStatus !== "completed" && (
                  <p className="text-sm text-muted-foreground">
                    Complete the payment prompt sent by MakyPay, then check the status here.
                  </p>
                )}
                <div className="flex flex-wrap gap-3">
                  <button
                    type="button"
                    onClick={() => void checkPaymentStatus()}
                    disabled={paymentLoading}
                    className="rounded-xl bg-primary px-4 py-2.5 text-sm font-semibold text-primary-foreground disabled:opacity-60"
                  >
                    {paymentLoading ? "Checking…" : "Check payment"}
                  </button>
                  <a
                    href="/student/payments"
                    className="rounded-xl border border-border px-4 py-2.5 text-sm font-medium hover:bg-muted"
                  >
                    Payment history
                  </a>
                  {paymentStatus !== "completed" && (
                    <button
                      type="button"
                      onClick={() => setCheckoutOpen(false)}
                      className="rounded-xl border border-border px-4 py-2.5 text-sm font-medium hover:bg-muted"
                    >
                      Close
                    </button>
                  )}
                </div>
              </div>
            ) : (
              <>
                <fieldset className="space-y-2">
                  <legend className="text-sm font-medium">Payment method</legend>
                  <label className="flex items-center gap-2 rounded-xl border border-border p-3 text-sm">
                    <input
                      type="radio"
                      name="makypay-method"
                      value="mobile_money"
                      checked={paymentMethod === "mobile_money"}
                      onChange={() => setPaymentMethod("mobile_money")}
                    />
                    Mobile Money (MTN or Airtel)
                  </label>
                  <label className="flex items-center gap-2 rounded-xl border border-border p-3 text-sm">
                    <input
                      type="radio"
                      name="makypay-method"
                      value="card"
                      checked={paymentMethod === "card"}
                      onChange={() => setPaymentMethod("card")}
                    />
                    Card (Visa or Mastercard)
                  </label>
                </fieldset>

                {paymentMethod === "mobile_money" ? (
                  <label className="block space-y-2 text-sm font-medium">
                    Uganda mobile number
                    <input
                      type="tel"
                      autoComplete="tel"
                      required
                      value={phoneNumber}
                      onChange={(event) => setPhoneNumber(event.target.value)}
                      placeholder="+256 7XX XXX XXX"
                      className="w-full rounded-xl border border-border bg-background px-3 py-2.5 font-normal outline-none focus:ring-2 focus:ring-primary/40"
                    />
                  </label>
                ) : (
                  <label className="block space-y-2 text-sm font-medium">
                    Email for secure card checkout
                    <input
                      type="email"
                      autoComplete="email"
                      required
                      value={payerEmail}
                      onChange={(event) => setPayerEmail(event.target.value)}
                      placeholder="you@example.com"
                      className="w-full rounded-xl border border-border bg-background px-3 py-2.5 font-normal outline-none focus:ring-2 focus:ring-primary/40"
                    />
                  </label>
                )}

                <div className="flex flex-wrap justify-end gap-3">
                  <button
                    type="button"
                    onClick={() => setCheckoutOpen(false)}
                    disabled={paymentLoading}
                    className="rounded-xl border border-border px-4 py-2.5 text-sm font-medium hover:bg-muted disabled:opacity-60"
                  >
                    Cancel
                  </button>
                  <button
                    type="button"
                    onClick={() => void startPayment()}
                    disabled={
                      paymentLoading ||
                      (paymentMethod === "mobile_money" && !phoneNumber.trim()) ||
                      (paymentMethod === "card" && !payerEmail.trim())
                    }
                    className="rounded-xl bg-primary px-4 py-2.5 text-sm font-semibold text-primary-foreground disabled:cursor-not-allowed disabled:opacity-60"
                  >
                    {paymentLoading ? "Starting…" : "Continue to payment"}
                  </button>
                </div>
              </>
            )}
          </section>
        </div>
      )}
    </div>
  );
}
