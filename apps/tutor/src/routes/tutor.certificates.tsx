import { createFileRoute } from "@tanstack/react-router";
import { AlertCircle, ChevronDown, Plus, Search } from "lucide-react";
import { useEffect, useMemo, useState } from "react";
import {
  getMyCertificates,
  getPublishedTutorCourses,
  getTutorStudents,
  issueCertificate,
} from "@/lib/api";
import { useAuth } from "@/lib/auth";
import { TutorPageSkeleton } from "@/components/tutor-page-skeleton";

export const Route = createFileRoute("/tutor/certificates")({
  component: TutorCertificates,
  pendingComponent: () => <TutorPageSkeleton variant="certificates" />,
});

type TutorCertificate = {
  id: string;
  courseId: string;
  course: string;
  student: string;
  email: string;
  issuedAt: string;
  status: "Valid" | "Revoked" | "Unknown";
};

function asRecord(value: unknown): Record<string, unknown> {
  return typeof value === "object" && value !== null ? (value as Record<string, unknown>) : {};
}

function stringValue(value: unknown): string {
  return typeof value === "string" || typeof value === "number" ? String(value).trim() : "";
}

function normalizeCertificate(
  value: unknown,
  courseTitles: Map<string, string>,
  index: number,
): TutorCertificate | null {
  const certificate = asRecord(value);
  const course = asRecord(certificate.course ?? certificate.course_detail);
  const courseId = stringValue(certificate.course_id ?? course.id);
  const courseTitle = courseTitles.get(courseId);
  if (!courseId || !courseTitle) return null;

  const student = asRecord(certificate.user ?? certificate.student);
  const fullName = stringValue(
    student.full_name ?? certificate.user_name ?? certificate.student_name,
  );
  const name =
    fullName ||
    [stringValue(student.first_name), stringValue(student.second_name ?? student.last_name)]
      .filter(Boolean)
      .join(" ") ||
    stringValue(student.username) ||
    stringValue(student.email) ||
    "Student";
  const issueValue = stringValue(certificate.issued_at ?? certificate.created_at);
  const issueDate = issueValue ? new Date(issueValue) : null;
  const valid = certificate.is_valid ?? certificate.valid;

  return {
    id: stringValue(certificate.number ?? certificate.id) || `Certificate ${index + 1}`,
    courseId,
    course: courseTitle,
    student: name,
    email: stringValue(student.email ?? certificate.user_email),
    issuedAt:
      issueDate && !Number.isNaN(issueDate.getTime()) ? issueDate.toLocaleDateString() : "—",
    status:
      certificate.revoked_at || valid === false ? "Revoked" : valid === true ? "Valid" : "Unknown",
  };
}

function TutorCertificates() {
  const { user } = useAuth();
  const [query, setQuery] = useState("");
  const [courseFilter, setCourseFilter] = useState("all");
  const [statusFilter, setStatusFilter] = useState("all");
  const [certificates, setCertificates] = useState<TutorCertificate[]>([]);
  const [courses, setCourses] = useState<Array<{ id: string; title: string }>>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [showIssue, setShowIssue] = useState(false);
  const [issueCourseId, setIssueCourseId] = useState("");
  const [issueStudentId, setIssueStudentId] = useState("");
  const [studentOptions, setStudentOptions] = useState<
    Array<{ id: string; name: string; courseId: string }>
  >([]);
  const [issuing, setIssuing] = useState(false);
  const [issueMessage, setIssueMessage] = useState("");

  useEffect(() => {
    let active = true;
    setLoading(true);
    setError(null);
    setCertificates([]);
    setCourses([]);
    if (!user?.id) {
      setError("Your tutor profile could not be identified.");
      setLoading(false);
      return () => {
        active = false;
      };
    }

    Promise.all([getPublishedTutorCourses(user.id), getMyCertificates()])
      .then(([publishedCourses, records]) => {
        if (!active) return;
        const courseTitles = new Map<string, string>(
          publishedCourses.map((course) => [course.id, course.title]),
        );
        setCourses(publishedCourses.map((course) => ({ id: course.id, title: course.title })));
        setCertificates(
          records
            .map((certificate, index) => normalizeCertificate(certificate, courseTitles, index))
            .filter((certificate): certificate is TutorCertificate => certificate !== null),
        );
      })
      .catch((cause: unknown) => {
        if (active)
          setError(cause instanceof Error ? cause.message : "Could not load certificates.");
      })
      .finally(() => {
        if (active) setLoading(false);
      });

    return () => {
      active = false;
    };
  }, [user?.id]);

  const filtered = useMemo(() => {
    const normalized = query.trim().toLowerCase();
    return certificates.filter((certificate) => {
      const matchesQuery =
        !normalized ||
        certificate.id.toLowerCase().includes(normalized) ||
        certificate.course.toLowerCase().includes(normalized) ||
        certificate.student.toLowerCase().includes(normalized) ||
        certificate.email.toLowerCase().includes(normalized);
      const matchesCourse = courseFilter === "all" || certificate.courseId === courseFilter;
      const matchesStatus =
        statusFilter === "all" || certificate.status.toLowerCase() === statusFilter;
      return matchesQuery && matchesCourse && matchesStatus;
    });
  }, [certificates, query, courseFilter, statusFilter]);

  async function openIssueCertificate() {
    setIssueMessage("");
    setIssueCourseId(courseFilter !== "all" ? courseFilter : (courses[0]?.id ?? ""));
    setIssueStudentId("");
    setShowIssue(true);
    try {
      const records = await getTutorStudents(courses.map((course) => course.id));
      const options = records.flatMap((record: unknown) => {
        const enrollment = asRecord(record);
        const userRecord = asRecord(enrollment.user);
        const studentRecord = asRecord(
          enrollment.student ??
            enrollment.profile ??
            enrollment.student_profile ??
            enrollment.learner,
        );
        const profileRecord = asRecord(
          studentRecord.profile ?? userRecord.profile ?? enrollment.student_profile,
        );
        const student = { ...studentRecord, ...userRecord, ...profileRecord };
        const course = asRecord(
          enrollment.course ?? enrollment.course_detail ?? enrollment.course_data,
        );
        const courseId = stringValue(
          enrollment.course_id ?? course.id ?? enrollment.enrolled_course_id,
        );
        const id = stringValue(
          enrollment.user_id ?? enrollment.student_id ?? student.user_id ?? student.id,
        );
        if (!id) return [];
        const fullName = stringValue(
          student.full_name ??
            student.display_name ??
            student.name ??
            enrollment.user_name ??
            enrollment.student_name,
        );
        const name =
          fullName ||
          [
            stringValue(
              student.first_name ??
                student.given_name ??
                enrollment.first_name ??
                enrollment.student_first_name,
            ),
            stringValue(
              student.second_name ??
                student.last_name ??
                student.family_name ??
                enrollment.second_name ??
                enrollment.last_name ??
                enrollment.student_second_name ??
                enrollment.student_last_name,
            ),
          ]
            .filter(Boolean)
            .join(" ") ||
          stringValue(student.username) ||
          stringValue(student.email) ||
          "Student";
        return [{ id, name, courseId }];
      });
      setStudentOptions(Array.from(new Map(options.map((option) => [option.id, option])).values()));
    } catch (cause) {
      setIssueMessage(cause instanceof Error ? cause.message : "Could not load students.");
    }
  }

  async function handleIssueCertificate() {
    if (!issueCourseId || !issueStudentId) {
      setIssueMessage("Choose both a course and a student.");
      return;
    }
    setIssuing(true);
    setIssueMessage("");
    try {
      await issueCertificate({ course_id: issueCourseId, user_id: issueStudentId });
      setIssueMessage("Certificate issued successfully.");
      setShowIssue(false);
      setLoading(true);
      const records = await getMyCertificates();
      if (user?.id) {
        const courseTitles = new Map<string, string>(
          courses.map((course) => [course.id, course.title]),
        );
        setCertificates(
          records
            .map((certificate, index) => normalizeCertificate(certificate, courseTitles, index))
            .filter((certificate): certificate is TutorCertificate => certificate !== null),
        );
      }
    } catch (cause) {
      setIssueMessage(cause instanceof Error ? cause.message : "Could not issue the certificate.");
    } finally {
      setLoading(false);
      setIssuing(false);
    }
  }

  if (loading) {
    return <TutorPageSkeleton variant="certificates" />;
  }

  return (
    <div className="mx-auto flex w-full max-w-[1200px] flex-col gap-6 px-1 pb-24 sm:px-2 lg:pb-8">
      <div className="flex items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-[#1a4d2e] dark:text-[#a7d8ae]">Certificates</h1>
          <p className="mt-1 text-sm text-muted-foreground">
            Issue and review course certificates.
          </p>
        </div>
        <button
          type="button"
          onClick={() => void openIssueCertificate()}
          className="inline-flex shrink-0 items-center gap-2 rounded-lg bg-primary px-4 py-2.5 text-sm font-semibold text-primary-foreground transition hover:bg-primary-dark"
        >
          <Plus className="h-4 w-4" /> Issue certificate
        </button>
      </div>
      {error && (
        <div
          role="alert"
          className="flex items-start gap-3 rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700 dark:border-red-900 dark:bg-red-950/30 dark:text-red-200"
        >
          <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
          <span>{error}</span>
        </div>
      )}
      <section className="flex flex-col gap-4 rounded-xl border border-[#d1d5db] bg-white p-5 dark:border-[#293b30] dark:bg-[#111b16] md:flex-row md:items-center">
        <label className="relative flex min-w-0 flex-1 items-center">
          <Search className="absolute left-4 h-6 w-6 text-[#1f2937] dark:text-[#d1d5db]" />
          <input
            value={query}
            onChange={(event) => setQuery(event.target.value)}
            placeholder="Search certificate, student, or course..."
            className="w-full rounded-lg border border-[#d1d5db] py-3 pl-12 pr-4 text-base text-[#1f2937] outline-none placeholder:text-[#9ca3af] focus:border-[#9ca3af] dark:border-[#34493a] dark:bg-[#111b16] dark:text-white"
          />
        </label>

        <div className="flex w-full gap-4 md:w-auto">
          <label className="relative flex-1 md:w-[180px] md:flex-none">
            <select
              value={courseFilter}
              onChange={(event) => setCourseFilter(event.target.value)}
              className="h-[48px] w-full appearance-none rounded-lg border border-[#d1d5db] bg-[#f3f4f6] pl-5 pr-10 text-base font-semibold text-[#6b7280] outline-none dark:border-[#34493a] dark:bg-[#24352a] dark:text-[#d1d5db]"
            >
              <option value="all">All Courses</option>
              {courses.map((course) => (
                <option key={course.id} value={course.id}>
                  {course.title}
                </option>
              ))}
            </select>
            <ChevronDown className="pointer-events-none absolute right-4 top-1/2 h-[18px] w-[18px] -translate-y-1/2 text-[#1f2937] dark:text-[#d1d5db]" />
          </label>

          <label className="relative flex-1 md:w-[180px] md:flex-none">
            <select
              value={statusFilter}
              onChange={(event) => setStatusFilter(event.target.value)}
              className="h-[48px] w-full appearance-none rounded-lg border border-[#d1d5db] bg-[#f3f4f6] pl-5 pr-10 text-base font-semibold text-[#6b7280] outline-none dark:border-[#34493a] dark:bg-[#24352a] dark:text-[#d1d5db]"
            >
              <option value="all">All Statuses</option>
              <option value="valid">Valid</option>
              <option value="revoked">Revoked</option>
              <option value="unknown">Unknown</option>
            </select>
            <ChevronDown className="pointer-events-none absolute right-4 top-1/2 h-[18px] w-[18px] -translate-y-1/2 text-[#1f2937] dark:text-[#d1d5db]" />
          </label>
        </div>
      </section>

      <section className="overflow-x-auto rounded-xl border border-[#d1d5db] bg-white dark:border-[#293b30] dark:bg-[#111b16]">
        <table className="w-full min-w-[800px] border-collapse text-left">
          <thead>
            <tr className="text-[#374151] dark:text-[#d1d5db]">
              <th className="w-[20%] px-6 py-[18px] text-[16px] font-medium">Certificate ID</th>
              <th className="w-[30%] px-6 py-[18px] text-[16px] font-medium">Course</th>
              <th className="w-[25%] px-6 py-[18px] text-[16px] font-medium">Student</th>
              <th className="w-[15%] px-6 py-[18px] text-[16px] font-medium">Issued</th>
              <th className="w-[10%] px-6 py-[18px] text-[16px] font-medium">Status</th>
            </tr>
          </thead>
          <tbody>
            {filtered.map((certificate) => (
              <tr
                key={certificate.id}
                className="border-t border-[#d1d5db] text-[15px] text-[#6b7280] transition hover:bg-[#f9fafb] dark:border-[#293b30] dark:text-[#a6b8aa] dark:hover:bg-[#17251d]"
              >
                <td className="px-6 py-[18px] font-medium">{certificate.id}</td>
                <td className="px-6 py-[18px]">
                  <div className="max-w-[400px] truncate font-medium" title={certificate.course}>
                    {certificate.course}
                  </div>
                </td>
                <td className="px-6 py-[18px]">
                  <div className="font-medium">{certificate.student}</div>
                  {certificate.email && <div className="mt-1 text-xs">{certificate.email}</div>}
                </td>
                <td className="px-6 py-[18px]">{certificate.issuedAt}</td>
                <td className="px-6 py-[18px]">{certificate.status}</td>
              </tr>
            ))}
          </tbody>
        </table>

        {!loading && !error && filtered.length === 0 && (
          <div className="border-t border-[#d1d5db] px-6 py-12 text-center text-sm text-[#6b7280] dark:border-[#293b30] dark:text-[#a6b8aa]">
            {courses.length === 0
              ? "No published courses are available for your tutor account."
              : certificates.length === 0
                ? "No certificates have been issued for your published courses yet."
                : "No certificates match these filters."}
          </div>
        )}
      </section>
      {showIssue && (
        <div
          className="fixed inset-0 z-[80] grid place-items-center bg-black/50 p-4"
          role="presentation"
        >
          <section
            role="dialog"
            aria-modal="true"
            aria-labelledby="issue-certificate-title"
            className="w-full max-w-md rounded-xl border border-border bg-card p-5 shadow-xl"
          >
            <h2 id="issue-certificate-title" className="text-lg font-semibold text-foreground">
              Issue certificate
            </h2>
            <div className="mt-4 space-y-4">
              <label className="block space-y-1.5">
                <span className="text-sm font-medium text-foreground">Course</span>
                <select
                  value={issueCourseId}
                  onChange={(event) => {
                    setIssueCourseId(event.target.value);
                    setIssueStudentId("");
                  }}
                  className="h-11 w-full rounded-lg border border-border bg-background px-3 text-sm text-foreground"
                >
                  <option value="">Select a course</option>
                  {courses.map((course) => (
                    <option key={course.id} value={course.id}>
                      {course.title}
                    </option>
                  ))}
                </select>
              </label>
              <label className="block space-y-1.5">
                <span className="text-sm font-medium text-foreground">Student</span>
                <select
                  value={issueStudentId}
                  onChange={(event) => setIssueStudentId(event.target.value)}
                  className="h-11 w-full rounded-lg border border-border bg-background px-3 text-sm text-foreground"
                >
                  <option value="">Select a student</option>
                  {studentOptions
                    .filter(
                      (student) =>
                        !issueCourseId || !student.courseId || student.courseId === issueCourseId,
                    )
                    .map((student) => (
                      <option key={student.id} value={student.id}>
                        {student.name}
                      </option>
                    ))}
                </select>
              </label>
              {issueMessage && (
                <p role="status" className="text-sm text-destructive">
                  {issueMessage}
                </p>
              )}
              <div className="flex justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setShowIssue(false)}
                  className="rounded-lg border border-border px-4 py-2 text-sm font-medium hover:bg-secondary"
                >
                  Cancel
                </button>
                <button
                  type="button"
                  onClick={() => void handleIssueCertificate()}
                  disabled={issuing}
                  className="rounded-lg bg-primary px-4 py-2 text-sm font-semibold text-primary-foreground hover:bg-primary-dark disabled:opacity-50"
                >
                  {issuing ? "Issuing..." : "Issue"}
                </button>
              </div>
            </div>
          </section>
        </div>
      )}
    </div>
  );
}

export default TutorCertificates;
