import type {
  CourseStudyPageApi,
  CourseStudyPageCourse,
  CourseStudyPageData,
} from "../../../student/src/components/course-study-interface";
import type {
  CourseDetailsViewApi,
  CourseDetailsViewCourse,
  CourseDetailsViewModule,
} from "../../../student/src/components/course-details-view";
import type { CourseBuilderApi } from "../../../tutor/src/components/course-builder";
import { uploadCourseLessonFile, uploadPptPresentation } from "../../../tutor/src/lib/api";
import type { CourseReviewRecord } from "../../../tutor/src/lib/api";
import type { CourseInstructor, CourseRatingSummary, Quiz } from "../../../student/src/lib/api";
import { resolveCourseThumbnail } from "@/components/course-thumb";
import { apiRequest, getCurrentUser, uploadCourseThumbnail } from "./api";

type ApiRecord = Record<string, unknown>;

export type AdminLearningCourse = {
  id: string;
  slug: string;
  title: string;
  description: string;
  level: string;
  status: string;
  image: string;
  color: string;
  thumbnailUrl: string | null;
  instructor: string;
  duration: string;
  students: number | null;
  lessons: number | null;
  price: string;
  category: string;
  rating: number;
  reviews: number;
  createdAt: string;
  raw: ApiRecord;
};

export type AdminLearnerEnrollment = {
  id: string;
  courseId: string;
  courseTitle: string;
  courseSlug: string;
  status: string;
  expiresAt: string;
};

function asRecord(value: unknown): ApiRecord {
  return typeof value === "object" && value !== null && !Array.isArray(value)
    ? (value as ApiRecord)
    : {};
}

function readText(value: unknown, fallback = "") {
  return typeof value === "string" && value.trim() ? value.trim() : fallback;
}

function readNumber(value: unknown) {
  const parsed = Number(value);
  return Number.isFinite(parsed) ? parsed : 0;
}

function readOptionalNumber(value: unknown) {
  if (value === null || value === undefined || value === "") return null;
  const parsed = Number(value);
  return Number.isFinite(parsed) ? parsed : null;
}

function readRecords(payload: unknown, key: string): ApiRecord[] {
  if (Array.isArray(payload)) return payload.map(asRecord);
  const record = asRecord(payload);
  const collection = Array.isArray(record.results)
    ? record.results
    : Array.isArray(record[key])
      ? record[key]
      : null;
  if (!collection) throw new Error(`The API did not return ${key}.`);
  return collection.map(asRecord);
}

function mapLearningCourse(
  value: ApiRecord,
  categoryNames: Map<string, string>,
): AdminLearningCourse {
  const category = asRecord(value.category);
  const instructor = asRecord(value.instructor ?? value.tutor);
  const rawPrice = Number(value.price);
  const currency = readText(value.currency).toUpperCase();
  const instructorName =
    readText(instructor.full_name) ||
    [readText(instructor.first_name), readText(instructor.second_name)].filter(Boolean).join(" ") ||
    readText(value.instructor ?? value.tutor);
  const price =
    readText(value.pricing).toLowerCase() === "free" ||
    (Number.isFinite(rawPrice) && rawPrice === 0)
      ? "Free"
      : Number.isFinite(rawPrice) && rawPrice > 0
        ? `${currency ? `${currency} ` : ""}${rawPrice.toLocaleString()}`
        : readText(value.price, "Free");
  return {
    id: readText(value.id),
    slug: readText(value.slug),
    title: readText(value.title, "Untitled course"),
    description: readText(value.description ?? value.summary),
    level: readText(value.level, "General"),
    status: readText(value.status),
    image: readText(value.image, "code"),
    color: readText(value.color, "#15803D"),
    thumbnailUrl: resolveCourseThumbnail(readText(value.thumbnail_url ?? value.thumbnail)) || null,
    instructor: instructorName || "Course instructor",
    duration: readText(value.duration ?? value.duration_text),
    students: readOptionalNumber(value.total_students ?? value.students),
    lessons: readOptionalNumber(
      value.total_lessons ??
        value.lesson_count ??
        value.lessons_count ??
        value.number_of_lessons ??
        (Array.isArray(value.lessons) ? value.lessons.length : value.lessons),
    ),
    price,
    category: readText(
      category.name ?? value.category_name ?? categoryNames.get(readText(value.category_id)),
      "General",
    ),
    rating: readNumber(value.avg_rating ?? value.rating),
    reviews: readNumber(value.total_reviews ?? value.reviews),
    createdAt: readText(value.created_at),
    raw: value,
  };
}

function mapEnrollment(value: ApiRecord): AdminLearnerEnrollment {
  const course = asRecord(value.course);
  return {
    id: readText(value.id),
    courseId: readText(value.course_id ?? course.id),
    courseTitle: readText(course.title ?? value.course_title, "Enrolled course"),
    courseSlug: readText(course.slug ?? value.course_slug),
    status: readText(value.status, "Active"),
    expiresAt: readText(value.expires_at),
  };
}

export async function getAdminLearningHomeData() {
  const [coursePayload, enrollmentPayload, profile, categoryPayload] = await Promise.all([
    apiRequest<unknown>("/courses/"),
    apiRequest<unknown>("/enrollments/"),
    getCurrentUser(),
    apiRequest<unknown>("/categories/"),
  ]);
  const userId = readText(profile?.id);
  if (!userId) throw new Error("The API did not return your admin profile.");

  const categoryRecords = readRecords(categoryPayload, "categories");
  const categoryNamesById = new Map(
    categoryRecords.map((category) => [readText(category.id), readText(category.name)]),
  );
  const categoryNames = new Map(
    categoryRecords.map((category) => {
      const name = readText(category.name);
      const parentName = categoryNamesById.get(readText(category.parent_id));
      return [readText(category.id), parentName ? `${parentName} / ${name}` : name];
    }),
  );
  const courses = readRecords(coursePayload, "courses")
    .map((course) => mapLearningCourse(course, categoryNames))
    .filter((course) => course.id && course.slug && course.status.toLowerCase() === "published");
  const allEnrollmentRecords = readRecords(enrollmentPayload, "enrollments");
  const learnerIdsByCourse = new Map<string, Set<string>>();
  for (const record of allEnrollmentRecords) {
    const course = asRecord(record.course);
    const courseId = readText(record.course_id ?? course.id);
    if (!courseId) continue;
    const status = readText(record.status, "active").toLowerCase();
    if (["expired", "cancelled", "dropped", "withdrawn"].includes(status)) continue;
    const user = asRecord(record.user);
    const learnerId = readText(record.user_id ?? record.student_id ?? user.id);
    if (!learnerId) continue;
    if (!learnerIdsByCourse.has(courseId)) learnerIdsByCourse.set(courseId, new Set());
    learnerIdsByCourse.get(courseId)!.add(learnerId);
  }
  for (const course of courses) {
    const count = learnerIdsByCourse.get(course.id)?.size;
    if (count !== undefined) course.students = count;
  }
  const enrollments = allEnrollmentRecords
    .filter((record) => {
      const user = asRecord(record.user);
      return readText(record.user_id ?? user.id) === userId;
    })
    .filter((record) => readText(record.status).toLowerCase() !== "withdrawn")
    .map(mapEnrollment)
    .filter((enrollment) => enrollment.courseId);

  return { courses, enrollments, userId };
}

export async function getAdminLearningProgressByCourse(): Promise<Record<string, number>> {
  const response = asRecord(await apiRequest<unknown>("/analytics/student/"));
  const analytics = asRecord(response.analytics ?? response);
  const progressByCourse = Object.fromEntries(
    readRecords(analytics.course_progress, "course_progress").flatMap((record) => {
      const courseId = readText(record.course_id ?? asRecord(record.course).id);
      if (!courseId) return [];
      return [[courseId, readNumber(record.completion_percent)]];
    }),
  );
  return progressByCourse;
}

export async function enrollAdminInCourse(courseId: string) {
  const response = asRecord(
    await apiRequest<unknown>("/enrollments/", {
      method: "POST",
      body: JSON.stringify({ course_id: courseId }),
    }),
  );
  if (!Object.keys(asRecord(response.enrollment)).length) {
    throw new Error("The API did not confirm the enrollment.");
  }
}

export async function withdrawAdminFromCourse(enrollmentId: string) {
  await apiRequest<unknown>(`/enrollments/${encodeURIComponent(enrollmentId)}/withdraw/`, {
    method: "POST",
  });
}

function readApiItems(payload: unknown, key: string): ApiRecord[] {
  return readRecords(payload, key);
}

function getCourseOwnerId(course: ApiRecord) {
  const instructor = asRecord(course.instructor ?? course.tutor);
  return (
    [
      course.created_by,
      course.created_by_id,
      course.owner_id,
      course.instructor_id,
      course.tutor_id,
      instructor.id,
    ]
      .map((owner) =>
        typeof owner === "object" && owner !== null
          ? readText(asRecord(owner).id ?? asRecord(owner).user_id)
          : readText(owner),
      )
      .find(Boolean) ?? ""
  );
}

async function getOwnedAdminCourse(courseId: string) {
  const payload = asRecord(await apiRequest<unknown>(`/courses/${encodeURIComponent(courseId)}/`));
  const course = asRecord(payload.course ?? payload);
  const profile = await getCurrentUser();
  const userId = readText(profile?.id);
  if (!userId) throw new Error("Could not verify your account to edit this course.");
  const isAdmin = readText(profile?.role).toLowerCase() === "admin";
  if (getCourseOwnerId(course) !== userId && !isAdmin) {
    throw new Error("You can only edit courses you created.");
  }
  return course;
}

export async function getCourseReviewHistory(courseId: string): Promise<CourseReviewRecord[]> {
  const payload = await apiRequest<unknown>(`/courses/${encodeURIComponent(courseId)}/reviews/`);
  return readApiItems(payload, "results").map((record) => {
    const action = readText(record.action);
    if (action !== "submitted" && action !== "approved" && action !== "changes_requested") {
      throw new Error("The API returned an unsupported course review action.");
    }
    return {
      id: readText(record.id),
      reviewer_id: readText(record.reviewer_id) || null,
      action,
      rubric: Object.fromEntries(
        Object.entries(asRecord(record.rubric)).filter(
          (entry): entry is [string, boolean] => typeof entry[1] === "boolean",
        ),
      ),
      feedback: readText(record.feedback) || null,
      created_at: readText(record.created_at),
    };
  });
}

export async function recordCourseReview(
  courseId: string,
  action: "approve" | "request_changes",
  feedback: string,
) {
  return apiRequest<unknown>(`/courses/${encodeURIComponent(courseId)}/reviews/`, {
    method: "POST",
    body: JSON.stringify({ action, feedback }),
  });
}

export const adminCourseBuilderApi: CourseBuilderApi = {
  getCourseCategories: async () =>
    readApiItems(await apiRequest<unknown>("/categories/"), "categories").map((category) => ({
      id: readText(category.id),
      name: readText(category.name, "Uncategorized"),
      slug: readText(category.slug),
    })),
  getCourse: getOwnedAdminCourse,
  getCourseReviewHistory,
  getCourseModules: async (courseId) => {
    const payload = await apiRequest<unknown>(`/courses/${encodeURIComponent(courseId)}/modules/`);
    return Promise.all(
      readApiItems(payload, "modules").map(async (module, moduleIndex) => {
        const moduleId = readText(module.id);
        if (!moduleId) throw new Error(`Course section ${moduleIndex + 1} has no identifier.`);
        const lessonPayload = await apiRequest<unknown>(
          `/modules/${encodeURIComponent(moduleId)}/lessons/`,
        );
        return {
          ...module,
          id: moduleId,
          title: readText(module.title, `Module ${moduleIndex + 1}`),
          description: readText(module.description),
          lessons: readApiItems(lessonPayload, "lessons").map((lesson, lessonIndex) => ({
            ...lesson,
            id: readText(lesson.id),
            title: readText(lesson.title, `Lesson ${lessonIndex + 1}`),
            type: readText(lesson.type, "Video"),
            contentUrl: readText(lesson.content_url),
            notesText: readText(asRecord(lesson.notes).text),
            xpReward: readNumber(lesson.xp_value),
          })),
        };
      }),
    );
  },
  createCourse: (course) =>
    apiRequest<unknown>("/courses/", {
      method: "POST",
      body: JSON.stringify(course),
    }),
  patchCourse: async (courseId, data) => {
    await getOwnedAdminCourse(courseId);
    return apiRequest<unknown>(`/courses/${encodeURIComponent(courseId)}/`, {
      method: "PATCH",
      body: JSON.stringify(data),
    });
  },
  createTutorModule: (courseId, data) =>
    apiRequest<unknown>(`/courses/${encodeURIComponent(courseId)}/modules/`, {
      method: "POST",
      body: JSON.stringify(data),
    }),
  updateTutorModule: (moduleId, data) =>
    apiRequest<unknown>(`/modules/${encodeURIComponent(moduleId)}/`, {
      method: "PATCH",
      body: JSON.stringify(data),
    }),
  deleteTutorModule: (moduleId) =>
    apiRequest<void>(`/modules/${encodeURIComponent(moduleId)}/`, {
      method: "DELETE",
    }),
  createTutorLesson: (moduleId, data) =>
    apiRequest<unknown>(`/modules/${encodeURIComponent(moduleId)}/lessons/`, {
      method: "POST",
      body: JSON.stringify(data),
    }),
  updateTutorLesson: (lessonId, data) =>
    apiRequest<unknown>(`/lessons/${encodeURIComponent(lessonId)}/`, {
      method: "PATCH",
      body: JSON.stringify(data),
    }),
  deleteTutorLesson: (lessonId) =>
    apiRequest<void>(`/lessons/${encodeURIComponent(lessonId)}/`, {
      method: "DELETE",
    }),
  resolveTutorMedia: (value, folder) => {
    if (folder === "thumbnails") {
      return resolveCourseThumbnail(typeof value === "string" ? value : null) ?? "";
    }
    return readText(value);
  },
  uploadCourseLessonFile,
  uploadPptPresentation,
  uploadCourseThumbnail,
};

async function signResource(moduleId: string, value: unknown): Promise<string> {
  const path = readText(value);
  if (!path) return "";
  if (/^https?:\/\//i.test(path)) return path;
  const response = asRecord(
    await apiRequest<unknown>(`/modules/${encodeURIComponent(moduleId)}/resources/signed-url/`, {
      method: "POST",
      body: JSON.stringify({ path }),
    }),
  );
  const signedUrl = readText(response.signed_url);
  if (!signedUrl) throw new Error("The API did not return a signed course resource URL.");
  return signedUrl;
}

async function signResources(resources: unknown, moduleId: string) {
  if (!Array.isArray(resources)) return [];
  return Promise.all(
    resources.map(async (resource) => {
      if (typeof resource === "string") return signResource(moduleId, resource);
      const record = asRecord(resource);
      const path = record.url ?? record.path;
      if (typeof path !== "string") return resource;
      return { ...record, url: await signResource(moduleId, path) };
    }),
  );
}

async function getCourseModules(courseId: string, completedLessonIds: Set<string>) {
  const payload = await apiRequest<unknown>(`/courses/${encodeURIComponent(courseId)}/modules/`);
  const modules = readApiItems(payload, "modules");
  return Promise.all(
    modules.map(async (module, moduleIndex) => {
      const moduleId = readText(module.id);
      if (!moduleId) throw new Error(`Course section ${moduleIndex + 1} has no identifier.`);
      const lessons = Array.isArray(module.lessons)
        ? module.lessons
        : readApiItems(
            await apiRequest<unknown>(
              `/modules/${encodeURIComponent(moduleId)}/lessons/`,
            ),
            "lessons",
          );
      return {
        ...module,
        id: moduleId,
        title: readText(module.title, `Module ${moduleIndex + 1}`),
        module_order: readNumber(module.position) || moduleIndex + 1,
        lessons: await Promise.all(
          lessons.map(async (lesson, lessonIndex) => {
            const type = readText(lesson.type, "Video").toLowerCase();
            const contentUrl = await signResource(moduleId, lesson.content_url);
            const notes = asRecord(lesson.notes);
            const lessonId = readText(lesson.id);
            const isDocument = type === "pdf" || type === "ppt";
            return {
              ...lesson,
              id: lessonId,
              title: readText(lesson.title, `Lesson ${lessonIndex + 1}`),
              type: isDocument ? "document" : type,
              lesson_order: readNumber(lesson.position) || lessonIndex + 1,
              content_url: contentUrl,
              video_url: type === "video" ? contentUrl : "",
              video_url_resolved: type === "video" ? contentUrl : "",
              audio_file: type === "audio" ? contentUrl : "",
              audio_url: type === "audio" ? contentUrl : "",
              pdf_file: type === "pdf" ? contentUrl : "",
              ppt_file: type === "ppt" ? contentUrl : "",
              content: readText(notes.text ?? notes.content),
              description: readText(notes.description),
              notes: { text: readText(notes.text) },
              resources: await signResources(lesson.resources ?? notes.resources, moduleId),
              completed:
                Boolean(lesson.completed_at ?? lesson.completed) ||
                completedLessonIds.has(lessonId),
            };
          }),
        ),
      };
    }),
  );
}

function toStudyCourse(
  course: AdminLearningCourse,
  detail: ApiRecord,
  modules: CourseStudyPageData["modules"],
): CourseStudyPageCourse {
  const instructor = asRecord(detail.instructor);
  const rawLevel = readText(detail.level ?? course.raw.level);
  const level =
    rawLevel === "Fundamental"
      ? "Beginner"
      : (["General", "Beginner", "Intermediate", "Advanced"] as const).find(
          (candidate) => candidate === rawLevel,
        );
  const lessons = modules.flatMap((module) => module.lessons ?? []);
  return {
    id: course.id,
    slug: course.slug,
    title: readText(detail.title, course.title),
    instructor: readText(
      instructor.full_name ??
        [instructor.first_name, instructor.second_name].filter(Boolean).join(" "),
      "Course instructor",
    ),
    instructorTitle: readText(instructor.headline, "Course instructor"),
    category: course.category,
    level,
    duration: readText(detail.duration, "0 hours"),
    students: readNumber(detail.total_students ?? detail.students),
    rating: readNumber(detail.avg_rating ?? detail.rating),
    reviews: readNumber(detail.total_reviews ?? detail.reviews),
    certificate: Boolean(detail.certificate),
    price: readText(detail.price, "Free"),
    image: "network",
    thumbnail: course.thumbnailUrl,
    color: "#15803D",
    description: readText(detail.description ?? detail.summary, course.description),
    modules: modules.length,
    lessons: lessons.length,
    language: readText(detail.language) || undefined,
    instructorBio: readText(instructor.bio) || undefined,
    instructorAvatar: readText(instructor.avatar) || undefined,
    learningOutcomes: Array.isArray(detail.outcomes)
      ? detail.outcomes.filter((item): item is string => typeof item === "string")
      : undefined,
    requirements: Array.isArray(detail.requirements)
      ? detail.requirements.filter((item): item is string => typeof item === "string")
      : undefined,
    introVideoUrl: readText(detail.intro_video_url ?? detail.video_url) || undefined,
    raw: detail,
  };
}

function toRatingSummary(detail: ApiRecord): CourseRatingSummary {
  const notes = Array.isArray(detail.rating_notes) ? detail.rating_notes : [];
  return {
    avg_rating: readNumber(detail.avg_rating ?? detail.rating),
    total_reviews: readNumber(detail.total_reviews ?? detail.reviews),
    my_rating: null,
    my_note: null,
    can_rate: false,
    notes: notes.map((value) => {
      const note = asRecord(value);
      return {
        rating: readNumber(note.rating),
        note: readText(note.note),
        created_at: readText(note.created_at),
      };
    }),
  };
}

async function getAdminCourseDetailsModules(courseId: string): Promise<CourseDetailsViewModule[]> {
  const payload = await apiRequest<unknown>(`/courses/${encodeURIComponent(courseId)}/modules/`);
  const modules = readApiItems(payload, "modules");
  return Promise.all(
    modules.map(async (module, moduleIndex) => {
      const moduleId = readText(module.id);
      if (!moduleId) throw new Error(`Course section ${moduleIndex + 1} has no identifier.`);
      const lessonPayload = await apiRequest<unknown>(
        `/modules/${encodeURIComponent(moduleId)}/lessons/`,
      );
      return {
        id: moduleId,
        title: readText(module.title, `Module ${moduleIndex + 1}`),
        duration: readText(module.duration) || undefined,
        lessons: readApiItems(lessonPayload, "lessons").map((lesson, lessonIndex) => ({
          id: readText(lesson.id) || undefined,
          title: readText(lesson.title, `Lesson ${lessonIndex + 1}`),
          duration: readText(lesson.duration) || undefined,
        })),
      };
    }),
  );
}

async function getAdminCourseInstructor(courseId: string): Promise<CourseInstructor> {
  const payload = asRecord(
    await apiRequest<unknown>(`/courses/${encodeURIComponent(courseId)}/instructor/`),
  );
  const instructor = asRecord(payload.instructor ?? payload);
  if (!Object.keys(instructor).length) {
    throw new Error("The API did not return instructor details for this course.");
  }
  return {
    id: readText(instructor.id),
    first_name: readText(instructor.first_name) || undefined,
    second_name: readText(instructor.second_name) || undefined,
    headline: readText(instructor.headline) || undefined,
    bio: readText(instructor.bio) || undefined,
    country: readText(instructor.country) || undefined,
    socials: asRecord(instructor.socials),
    avatar:
      readText(instructor.avatar ?? instructor.avatar_url ?? instructor.profile_picture) || null,
  };
}

export const adminCourseDetailsApi: CourseDetailsViewApi = {
  getCourseModules: getAdminCourseDetailsModules,
  getCourseInstructor: getAdminCourseInstructor,
  getCourseRating: async (courseId) => {
    const response = asRecord(
      await apiRequest<unknown>(`/courses/${encodeURIComponent(courseId)}/`),
    );
    return toRatingSummary(asRecord(response.course ?? response));
  },
  submitCourseRating: async () => {
    throw new Error("Course ratings can only be submitted by enrolled students.");
  },
  isEnrolled: async (courseId) => {
    const { enrollments } = await getAdminLearningHomeData();
    return enrollments.some(
      (enrollment) =>
        enrollment.courseId === courseId &&
        ["active", "extension", "completed"].includes(enrollment.status.toLowerCase()),
    );
  },
  enroll: enrollAdminInCourse,
};

export async function getAdminCourseDetailsPageData(course: AdminLearningCourse): Promise<{
  course: CourseDetailsViewCourse;
  modules: CourseDetailsViewModule[];
  curriculumError: string | null;
  instructor: CourseInstructor | null;
  instructorError: string | null;
  ratingSummary: CourseRatingSummary;
  ratingError: string | null;
}> {
  const detailPayload = await apiRequest<unknown>(`/courses/${encodeURIComponent(course.id)}/`);
  const response = asRecord(detailPayload);
  const detail = asRecord(response.course ?? response);
  const [modulesResult, instructorResult] = await Promise.allSettled([
    adminCourseDetailsApi.getCourseModules(course.id),
    adminCourseDetailsApi.getCourseInstructor(course.id),
  ]);

  let modules: CourseDetailsViewModule[] = [];
  let curriculumError: string | null = null;
  if (modulesResult.status === "fulfilled") {
    modules = modulesResult.value;
  } else {
    console.error("Failed to load course curriculum:", modulesResult.reason);
    curriculumError =
      modulesResult.reason instanceof Error
        ? modulesResult.reason.message
        : "Could not load the course curriculum.";
  }

  let instructor: CourseInstructor | null = null;
  let instructorError: string | null = null;
  if (instructorResult.status === "fulfilled") {
    instructor = instructorResult.value;
  } else {
    console.error("Failed to load course instructor:", instructorResult.reason);
    instructorError =
      instructorResult.reason instanceof Error
        ? instructorResult.reason.message
        : "Could not load instructor details.";
  }

  const courseData = toStudyCourse(course, detail, modules);
  const lessonCount = modules.reduce((total, module) => total + (module.lessons?.length ?? 0), 0);
  return {
    course: {
      ...courseData,
      modules: modules.length || readNumber(detail.total_modules ?? detail.module_count),
      lessons: lessonCount || readNumber(detail.total_lessons ?? detail.lesson_count),
    },
    modules,
    curriculumError,
    instructor,
    instructorError,
    ratingSummary: toRatingSummary(detail),
    ratingError: null,
  };
}

async function getAdminQuiz(quizId: string): Promise<Quiz> {
  const [quizPayload, questionsPayload] = await Promise.all([
    apiRequest<unknown>(`/quizzes/${encodeURIComponent(quizId)}/`),
    apiRequest<unknown>(`/quizzes/${encodeURIComponent(quizId)}/questions/`),
  ]);
  const quizResponse = asRecord(quizPayload);
  const quiz = asRecord(quizResponse.quiz ?? quizResponse);
  const questions = readApiItems(questionsPayload, "questions");
  const sessionPayload = asRecord(
    await apiRequest<unknown>(`/quizzes/${encodeURIComponent(quizId)}/attempts/start/`, {
      method: "POST",
    }),
  );
  const attemptSession = asRecord(sessionPayload.attempt_session ?? sessionPayload);
  const attemptSessionId = readText(attemptSession.id);
  const startedAt = readText(attemptSession.started_at);
  if (!attemptSessionId || !startedAt) {
    throw new Error("The API did not return a timed quiz attempt session.");
  }
  return {
    id: readText(quiz.id, quizId),
    title: readText(quiz.title, readText(quiz.objectives, "Knowledge check")),
    description: readText(quiz.objectives),
    durationMinutes: readNumber(attemptSession.duration_minutes ?? quiz.duration_minutes) || 10,
    attemptSessionId,
    startedAt,
    questions: questions.map((question) => {
      const questionId = readText(question.id);
      const answers = Array.isArray(question.answers) ? question.answers : [];
      return {
        id: questionId,
        prompt: readText(question.question),
        type: "multiple_choice",
        choices: answers
          .filter((answer): answer is string => typeof answer === "string")
          .map((answer, index) => ({
            id: `${questionId}-${index}`,
            label: answer,
            value: answer,
          })),
      };
    }),
  };
}

export const adminStudyPageApi: CourseStudyPageApi = {
  getCourseRating: async (courseId) => {
    const response = asRecord(
      await apiRequest<unknown>(`/courses/${encodeURIComponent(courseId)}/`),
    );
    return toRatingSummary(asRecord(response.course ?? response));
  },
  submitCourseRating: async () => {
    throw new Error("Course ratings can only be submitted by enrolled students.");
  },
  getQuizzesForLesson: async (lessonId) =>
    readApiItems(
      await apiRequest<unknown>(`/lessons/${encodeURIComponent(lessonId)}/quizzes/`),
      "quizzes",
    ).map((quiz) => ({
      id: readText(quiz.id),
      title: readText(quiz.title, readText(quiz.objectives, "Knowledge check")),
      description: readText(quiz.objectives),
      durationMinutes: readNumber(quiz.duration_minutes) || 10,
      questions: [],
    })),
  getQuiz: getAdminQuiz,
  markLessonComplete: (lessonId) =>
    apiRequest<unknown>(`/lessons/${encodeURIComponent(lessonId)}/complete/`, {
      method: "POST",
    }),
  submitQuizAnswers: (quizId, answers, attemptSessionId) =>
    apiRequest<unknown>(`/quizzes/${encodeURIComponent(quizId)}/attempts/`, {
      method: "POST",
      body: JSON.stringify({ answers, attempt_session_id: attemptSessionId }),
    }),
};

export async function getAdminStudyPageData(slug: string): Promise<CourseStudyPageData> {
  const [home, progressPayload] = await Promise.all([
    getAdminLearningHomeData(),
    apiRequest<unknown>("/lesson-progress/"),
  ]);
  const course = home.courses.find((item) => item.slug === slug);
  if (!course) throw new Error("This published course is not available.");

  const enrollment = home.enrollments.find((item) => item.courseId === course.id);
  if (
    !enrollment ||
    !["active", "extension", "completed"].includes(enrollment.status.toLowerCase())
  ) {
    throw new Error("Enroll in this course from My Learning before opening the study page.");
  }

  const detailPayload = await apiRequest<unknown>(`/courses/${encodeURIComponent(course.id)}/`);
  const detailResponse = asRecord(detailPayload);
  const detail = asRecord(detailResponse.course ?? detailResponse);
  const progress = readApiItems(progressPayload, "progress");
  const completedLessonIds = new Set(
    progress
      .filter((record) => Boolean(record.completed_at ?? record.completed))
      .map((record) => readText(record.lesson_id ?? asRecord(record.lesson).id))
      .filter(Boolean),
  );
  const loadedModules = await getCourseModules(course.id, completedLessonIds);
  const ratingSummary = toRatingSummary(detail);
  const courseData = toStudyCourse(course, detail, loadedModules);
  const completedLessons = loadedModules
    .flatMap((module) => module.lessons ?? [])
    .filter((lesson) => Boolean(lesson.completed)).length;

  return {
    course: courseData,
    modules: loadedModules,
    enrollmentProgress: courseData.lessons
      ? Math.round((completedLessons / courseData.lessons) * 100)
      : 0,
    ratingSummary,
  };
}
