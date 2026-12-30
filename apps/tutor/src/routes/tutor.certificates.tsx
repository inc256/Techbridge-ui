import { createFileRoute } from "@tanstack/react-router";
import { AlertCircle, Palette, Search } from "lucide-react";
import { useEffect, useMemo, useState } from "react";
import {
  getCertificateBranding,
  getMyCertificates,
  getPublishedTutorCourses,
  patchCourse,
} from "@/lib/api";
import { useAuth } from "@/lib/auth";
import { TutorPageSkeleton } from "@/components/tutor-page-skeleton";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  certificateStyles,
  emptyCertificateBranding,
  normalizeCertificateTemplate,
  renderCertificateMarkup,
  type CertificateBranding,
} from "../../../student/src/lib/certificate-designs";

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

type TutorCourseCertificate = {
  id: string;
  title: string;
  certificateEnabled: boolean;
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
  const [courses, setCourses] = useState<TutorCourseCertificate[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [showConfigure, setShowConfigure] = useState(false);
  const [selectedCourseId, setSelectedCourseId] = useState("");
  const [certificateEnabled, setCertificateEnabled] = useState(false);
  const [savingConfiguration, setSavingConfiguration] = useState(false);
  const [configurationMessage, setConfigurationMessage] = useState("");
  const [branding, setBranding] = useState<CertificateBranding>(emptyCertificateBranding);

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

    Promise.all([getPublishedTutorCourses(user.id), getMyCertificates(), getCertificateBranding()])
      .then(([publishedCourses, records, certificateBranding]) => {
        if (!active) return;
        setBranding(certificateBranding);
        const courseTitles = new Map<string, string>(
          publishedCourses.map((course) => [course.id, course.title]),
        );
        setCourses(
          publishedCourses.map((course) => ({
            id: course.id,
            title: course.title,
            certificateEnabled: Boolean(
              course.raw.certificate ??
              course.raw.certificate_enabled ??
              course.raw.has_certificate ??
              false,
            ),
          })),
        );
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

  function openConfigureCertificates() {
    const course = courses.find((item) => item.id === courseFilter) ?? courses[0];
    setConfigurationMessage("");
    setSelectedCourseId(course?.id ?? "");
    setCertificateEnabled(course?.certificateEnabled ?? false);
    setShowConfigure(true);
  }

  function selectConfigurationCourse(courseId: string) {
    const course = courses.find((item) => item.id === courseId);
    setSelectedCourseId(courseId);
    setCertificateEnabled(course?.certificateEnabled ?? false);
  }

  async function saveCertificateConfiguration() {
    if (!selectedCourseId) {
      setConfigurationMessage("Choose a course before saving.");
      return;
    }
    setSavingConfiguration(true);
    setConfigurationMessage("");
    try {
      await patchCourse(selectedCourseId, {
        certificate: certificateEnabled,
        certificate_template: normalizeCertificateTemplate(null),
      });
      setCourses((current) =>
        current.map((course) =>
          course.id === selectedCourseId ? { ...course, certificateEnabled } : course,
        ),
      );
      setConfigurationMessage("Certificate settings saved for this course.");
      setShowConfigure(false);
    } catch (cause) {
      setConfigurationMessage(
        cause instanceof Error ? cause.message : "Could not save certificate settings.",
      );
    } finally {
      setSavingConfiguration(false);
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
            Choose a certificate design for each course. Certificates are issued automatically when
            students complete all course lessons.
          </p>
        </div>
        <button
          type="button"
          onClick={openConfigureCertificates}
          disabled={courses.length === 0}
          className="inline-flex shrink-0 items-center gap-2 rounded-lg bg-primary px-4 py-2.5 text-sm font-semibold text-primary-foreground transition hover:bg-primary-dark"
        >
          <Palette className="h-4 w-4" /> Choose certificate design
        </button>
      </div>
      {configurationMessage && !showConfigure && (
        <p role="status" className="text-sm text-green-700 dark:text-green-300">
          {configurationMessage}
        </p>
      )}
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
          <label className="min-w-0 flex-1 md:w-[180px] md:flex-none">
            <Select value={courseFilter} onValueChange={setCourseFilter}>
              <SelectTrigger
                aria-label="Filter by course"
                className="h-[48px] rounded-lg border-[#d1d5db] bg-[#f3f4f6] pl-5 text-base font-semibold text-[#6b7280] dark:border-[#34493a] dark:bg-[#24352a] dark:text-[#d1d5db]"
              >
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">All Courses</SelectItem>
                {courses.map((course) => (
                  <SelectItem key={course.id} value={course.id}>
                    {course.title}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </label>

          <label className="min-w-0 flex-1 md:w-[180px] md:flex-none">
            <Select value={statusFilter} onValueChange={setStatusFilter}>
              <SelectTrigger
                aria-label="Filter by certificate status"
                className="h-[48px] rounded-lg border-[#d1d5db] bg-[#f3f4f6] pl-5 text-base font-semibold text-[#6b7280] dark:border-[#34493a] dark:bg-[#24352a] dark:text-[#d1d5db]"
              >
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">All Statuses</SelectItem>
                <SelectItem value="valid">Valid</SelectItem>
                <SelectItem value="revoked">Revoked</SelectItem>
                <SelectItem value="unknown">Unknown</SelectItem>
              </SelectContent>
            </Select>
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
      {showConfigure && (
        <div
          className="fixed inset-0 z-[80] grid place-items-center bg-black/50 p-4"
          role="presentation"
        >
          <section
            role="dialog"
            aria-modal="true"
            aria-labelledby="configure-certificate-title"
            className="max-h-[90vh] w-full max-w-4xl overflow-y-auto rounded-xl border border-border bg-card p-5 shadow-xl"
          >
            <style>{certificateStyles}</style>
            <h2 id="configure-certificate-title" className="text-lg font-semibold text-foreground">
              Choose a course certificate
            </h2>
            <div className="mt-4 space-y-5">
              <label className="block space-y-1.5">
                <span className="text-sm font-medium text-foreground">Course</span>
                <Select
                  value={selectedCourseId || "none"}
                  onValueChange={(value) =>
                    selectConfigurationCourse(value === "none" ? "" : value)
                  }
                >
                  <SelectTrigger
                    aria-label="Course"
                    className="h-11 rounded-lg border-border bg-background text-sm text-foreground"
                  >
                    <SelectValue placeholder="Select a course" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="none">Select a course</SelectItem>
                    {courses.map((course) => (
                      <SelectItem key={course.id} value={course.id}>
                        {course.title}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </label>
              <label className="flex items-start gap-3 rounded-lg border border-border p-3">
                <input
                  type="checkbox"
                  checked={certificateEnabled}
                  onChange={(event) => setCertificateEnabled(event.target.checked)}
                  className="mt-0.5 h-4 w-4 accent-primary"
                />
                <span>
                  <span className="block text-sm font-medium text-foreground">
                    Automatically issue a certificate on course completion
                  </span>
                  <span className="mt-1 block text-xs text-muted-foreground">
                    Students receive this certificate after completing every lesson in the selected
                    course.
                  </span>
                </span>
              </label>
              {certificateEnabled && (
                <section className="space-y-3" aria-labelledby="certificate-design-title">
                  <div>
                    <h3
                      id="certificate-design-title"
                      className="text-sm font-semibold text-foreground"
                    >
                      Official TechBridge certificate
                    </h3>
                    <p className="mt-1 text-xs text-muted-foreground">
                      All eligible courses use the same branded A4 landscape certificate.
                    </p>
                  </div>
                  <div className="overflow-hidden rounded-lg border border-border">
                    <style>{certificateStyles}</style>
                    <div
                      dangerouslySetInnerHTML={{
                        __html: renderCertificateMarkup({
                          studentName: "Student Name",
                          courseName:
                            courses.find((course) => course.id === selectedCourseId)?.title ??
                            "Course Name",
                          date: "[DATE OF AWARD]",
                          year: String(new Date().getFullYear()),
                          branding,
                        }),
                      }}
                    />
                  </div>
                </section>
              )}
              {configurationMessage && (
                <p role="alert" className="text-sm text-destructive">
                  {configurationMessage}
                </p>
              )}
              <div className="flex justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setShowConfigure(false)}
                  className="rounded-lg border border-border px-4 py-2 text-sm font-medium hover:bg-secondary"
                >
                  Cancel
                </button>
                <button
                  type="button"
                  onClick={() => void saveCertificateConfiguration()}
                  disabled={savingConfiguration || !selectedCourseId}
                  className="rounded-lg bg-primary px-4 py-2 text-sm font-semibold text-primary-foreground hover:bg-primary-dark disabled:opacity-50"
                >
                  {savingConfiguration ? "Saving..." : "Save course certificate"}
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
