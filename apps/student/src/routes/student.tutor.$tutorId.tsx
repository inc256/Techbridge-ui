import { createFileRoute, Link, notFound } from "@tanstack/react-router";
import { ArrowLeft, ChevronRight, Globe } from "lucide-react";
import { CourseThumb } from "@/components/course-thumb";
import { getCourseInstructor, getCourses, type Course, type CourseInstructor } from "@/lib/api";

export const Route = createFileRoute("/student/tutor/$tutorId")({
  loader: async ({ params }) => {
    const courses = await getCourses();
    const tutorCourses = courses.filter((course) => {
      const raw = course.raw ?? {};
      const rawInstructor =
        typeof raw.instructor === "object" && raw.instructor !== null ? raw.instructor : {};
      return (
        String(
          raw.instructor_id ?? raw.instructorId ?? (rawInstructor as { id?: unknown }).id ?? "",
        ) === params.tutorId
      );
    });
    if (!tutorCourses.length) throw notFound();

    let instructor: CourseInstructor;
    try {
      instructor = await getCourseInstructor(tutorCourses[0].id);
    } catch {
      throw notFound();
    }
    return { instructor, tutorCourses };
  },
  component: TutorChannel,
  notFoundComponent: () => (
    <div className="mx-auto max-w-3xl p-8 text-center">
      <h1 className="text-xl font-semibold">Tutor page unavailable</h1>
      <Link to="/student/explore" className="mt-4 inline-block text-primary hover:underline">
        Browse courses
      </Link>
    </div>
  ),
});

function TutorChannel() {
  const { instructor, tutorCourses } = Route.useLoaderData();
  const name =
    instructor.full_name?.trim() ||
    instructor.name?.trim() ||
    [instructor.first_name, instructor.second_name].filter(Boolean).join(" ") ||
    "Tutor";
  const avatar = instructor.avatar ?? instructor.avatar_url ?? instructor.profile_picture ?? null;
  const website =
    typeof instructor.socials?.website === "string" ? instructor.socials.website.trim() : "";

  return (
    <main className="mx-auto w-full max-w-6xl px-4 py-8 sm:px-6">
      <Link
        to="/student/explore"
        className="mb-6 inline-flex items-center gap-2 text-sm font-medium text-muted-foreground hover:text-foreground"
      >
        <ArrowLeft className="h-4 w-4" /> Back to courses
      </Link>

      <section className="card-surface flex flex-col gap-5 p-5 sm:flex-row sm:items-center sm:p-7">
        <div className="grid h-24 w-24 shrink-0 place-items-center overflow-hidden rounded-full bg-primary/10 text-2xl font-semibold text-primary">
          {avatar ? (
            <img src={avatar} alt={name} className="h-full w-full object-cover" />
          ) : (
            name
              .split(" ")
              .slice(0, 2)
              .map((part) => part[0])
              .join("")
              .toUpperCase()
          )}
        </div>
        <div className="min-w-0">
          <p className="text-xs font-semibold uppercase tracking-widest text-primary">Tutor</p>
          <h1 className="mt-1 text-2xl font-bold sm:text-3xl">{name}</h1>
          {instructor.headline && (
            <p className="mt-1 text-sm font-medium text-muted-foreground">{instructor.headline}</p>
          )}
          {instructor.bio && (
            <p className="mt-3 max-w-3xl text-sm leading-relaxed text-muted-foreground">
              {instructor.bio}
            </p>
          )}
          {instructor.area_of_expertise && (
            <div className="mt-4">
              <h2 className="text-sm font-semibold">Areas of expertise</h2>
              <p className="mt-1 whitespace-pre-line text-sm leading-relaxed text-muted-foreground">
                {instructor.area_of_expertise}
              </p>
            </div>
          )}
          {instructor.academic_credentials && (
            <div className="mt-4">
              <h2 className="text-sm font-semibold">Academic credentials</h2>
              <p className="mt-1 whitespace-pre-line text-sm leading-relaxed text-muted-foreground">
                {instructor.academic_credentials}
              </p>
            </div>
          )}
          {instructor.cv_url?.startsWith("https://") && (
            <a
              href={instructor.cv_url}
              target="_blank"
              rel="noopener noreferrer"
              className="mt-4 inline-flex text-sm font-medium text-primary underline underline-offset-4"
            >
              View curriculum vitae
            </a>
          )}
          {website && (
            <a
              href={/^https?:\/\//i.test(website) ? website : `https://${website}`}
              target="_blank"
              rel="noreferrer"
              className="mt-3 inline-flex items-center gap-1.5 text-sm font-medium text-primary hover:underline"
            >
              <Globe className="h-4 w-4" /> Website
            </a>
          )}
        </div>
      </section>

      <section className="mt-8">
        <div className="mb-4 flex items-baseline justify-between gap-3">
          <h2 className="text-xl font-bold">Courses by {name}</h2>
          <span className="text-sm text-muted-foreground">
            {tutorCourses.length} {tutorCourses.length === 1 ? "course" : "courses"}
          </span>
        </div>
        <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
          {tutorCourses.map((course: Course) => (
            <Link
              key={course.id}
              to="/student/course/$slug"
              params={{ slug: course.slug }}
              className="card-surface group overflow-hidden transition-shadow hover:shadow-lg"
            >
              <CourseThumb
                variant={course.image}
                color={course.color}
                thumbnail={course.thumbnail}
                title={course.title}
              />
              <div className="p-4">
                <p className="text-xs font-medium text-primary">{course.category}</p>
                <h3 className="mt-1 line-clamp-2 font-semibold group-hover:text-primary">
                  {course.title}
                </h3>
                <div className="mt-3 flex items-center justify-between text-sm text-muted-foreground">
                  <span>{course.price || "Free"}</span>
                  <ChevronRight className="h-4 w-4 transition-transform group-hover:translate-x-1" />
                </div>
              </div>
            </Link>
          ))}
        </div>
      </section>
    </main>
  );
}
