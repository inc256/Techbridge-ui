import { createFileRoute } from "@tanstack/react-router";
import { PageSkeleton } from "@/components/ui/page-skeleton";
import {
  AlertCircle,
  Award,
  BookOpen,
  Calendar,
  CheckCircle,
  ChevronLeft,
  ChevronRight,
  Download,
  Plus,
  RefreshCw,
  Search,
  Shield,
  Users,
  X,
} from "lucide-react";
import { useCallback, useEffect, useState } from "react";
import {
  apiRequest,
  getAdminCertificates,
  getAdminUsers,
  type AdminCertificate,
  type AdminDirectoryUser,
} from "@/lib/api";

export const Route = createFileRoute("/admin/certificates")({
  component: AdminCertificates,
});

type Course = {
  id: string;
  title: string;
  status: string;
};

type IssueForm = {
  user_id: string;
  course_id: string;
};

type Toast = {
  message: string;
  success: boolean;
};

function Modal({
  title,
  onClose,
  children,
}: {
  title: string;
  onClose: () => void;
  children: React.ReactNode;
}) {
  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4"
      onClick={(event) => {
        if (event.target === event.currentTarget) onClose();
      }}
    >
      <div className="max-h-[90vh] w-full max-w-xl overflow-y-auto rounded-2xl bg-white shadow-2xl dark:bg-gray-800">
        <div className="sticky top-0 flex items-center justify-between border-b border-gray-200 bg-white p-5 dark:border-gray-700 dark:bg-gray-800">
          <h2 className="text-lg font-semibold text-gray-900 dark:text-white">{title}</h2>
          <button
            type="button"
            onClick={onClose}
            className="rounded-lg p-1 text-gray-400 hover:bg-gray-100 dark:hover:bg-gray-700"
            aria-label="Close"
          >
            <X size={20} />
          </button>
        </div>
        <div className="p-5">{children}</div>
      </div>
    </div>
  );
}

function escapeHtml(value: string) {
  return value.replace(
    /[&<>"']/g,
    (character) =>
      ({
        "&": "&amp;",
        "<": "&lt;",
        ">": "&gt;",
        '"': "&quot;",
        "'": "&#39;",
      })[character] ?? character,
  );
}

function AdminCertificates() {
  const pageSize = 50;
  const [certificates, setCertificates] = useState<AdminCertificate[]>([]);
  const [total, setTotal] = useState(0);
  const [page, setPage] = useState(1);
  const [busy, setBusy] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [toast, setToast] = useState<Toast | null>(null);
  const [modal, setModal] = useState<"verify" | "issue" | null>(null);
  const [verifyId, setVerifyId] = useState("");
  const [verifyBusy, setVerifyBusy] = useState(false);
  const [verifiedCertificate, setVerifiedCertificate] = useState<AdminCertificate | null>(null);
  const [verifyError, setVerifyError] = useState<string | null>(null);
  const [users, setUsers] = useState<AdminDirectoryUser[]>([]);
  const [initialUsers, setInitialUsers] = useState<AdminDirectoryUser[]>([]);
  const [courses, setCourses] = useState<Course[]>([]);
  const [optionsLoaded, setOptionsLoaded] = useState(false);
  const [loadingOptions, setLoadingOptions] = useState(false);
  const [optionsError, setOptionsError] = useState<string | null>(null);
  const [studentSearch, setStudentSearch] = useState("");
  const [issueForm, setIssueForm] = useState<IssueForm>({ user_id: "", course_id: "" });
  const [issueBusy, setIssueBusy] = useState(false);

  const showToast = (message: string, success = true) => {
    setToast({ message, success });
    window.setTimeout(() => setToast(null), 3500);
  };

  const loadCertificates = useCallback(async () => {
    setBusy(true);
    setError(null);
    try {
      const response = await getAdminCertificates({
        limit: pageSize,
        offset: (page - 1) * pageSize,
      });
      setCertificates(response.results);
      setTotal(response.total);
    } catch (loadError) {
      console.error("Failed to load certificates:", loadError);
      setError(loadError instanceof Error ? loadError.message : "Failed to load certificates");
    } finally {
      setBusy(false);
    }
  }, [page]);

  useEffect(() => {
    void loadCertificates();
  }, [loadCertificates]);

  const loadIssueOptions = async () => {
    setLoadingOptions(true);
    setOptionsError(null);
    try {
      const [usersResponse, coursesResponse] = await Promise.all([
        getAdminUsers({ role: "student", limit: 100 }),
        apiRequest<{ results: Course[] }>("/courses/"),
      ]);
      setUsers(usersResponse.results);
      setInitialUsers(usersResponse.results);
      setCourses(coursesResponse.results.filter((course) => course.status === "Published"));
      setOptionsLoaded(true);
    } catch (loadError) {
      console.error("Failed to load certificate options:", loadError);
      setOptionsError(
        loadError instanceof Error ? loadError.message : "Failed to load students and courses",
      );
    } finally {
      setLoadingOptions(false);
    }
  };

  useEffect(() => {
    if (modal !== "issue" || !optionsLoaded) return;
    const search = studentSearch.trim();
    if (!search) {
      setUsers(initialUsers);
      return;
    }

    const timer = window.setTimeout(() => {
      void getAdminUsers({ role: "student", search, limit: 100 })
        .then((response) => setUsers(response.results))
        .catch((searchError: unknown) => {
          console.error("Failed to search certificate recipients:", searchError);
          setOptionsError(
            searchError instanceof Error ? searchError.message : "Failed to search students",
          );
        });
    }, 350);
    return () => window.clearTimeout(timer);
  }, [initialUsers, modal, optionsLoaded, studentSearch]);

  const openIssueModal = () => {
    setModal("issue");
    setIssueForm({ user_id: "", course_id: "" });
    setStudentSearch("");
    setOptionsError(null);
    if (!optionsLoaded) void loadIssueOptions();
  };

  const verifyCertificate = async () => {
    if (!verifyId.trim()) return;
    setVerifyBusy(true);
    setVerifiedCertificate(null);
    setVerifyError(null);
    try {
      const response = await getAdminCertificates({
        certificate_id: verifyId.trim(),
        limit: 1,
      });
      setVerifiedCertificate(response.results[0] ?? null);
      if (!response.results[0]) setVerifyError("Certificate not found.");
    } catch (verifyFailure) {
      setVerifyError(
        verifyFailure instanceof Error ? verifyFailure.message : "Verification failed",
      );
    } finally {
      setVerifyBusy(false);
    }
  };

  const issueCertificate = async () => {
    if (!issueForm.user_id || !issueForm.course_id) {
      showToast("Select a student and a course.", false);
      return;
    }
    setIssueBusy(true);
    try {
      await apiRequest("/certificates/", {
        method: "POST",
        body: JSON.stringify(issueForm),
      });
      showToast("Certificate issued.");
      setModal(null);
      setIssueForm({ user_id: "", course_id: "" });
      await loadCertificates();
    } catch (issueError) {
      showToast(
        issueError instanceof Error ? issueError.message : "Failed to issue certificate.",
        false,
      );
    } finally {
      setIssueBusy(false);
    }
  };

  const downloadCertificate = (certificate: AdminCertificate) => {
    const printWindow = window.open("", "_blank");
    if (!printWindow) {
      showToast("Allow pop-ups to print this certificate.", false);
      return;
    }
    const userName = escapeHtml(certificate.user_name);
    const courseTitle = escapeHtml(certificate.course_title);
    const certificateId = escapeHtml(certificate.id);
    const issuedDate = certificate.issued_at
      ? new Date(certificate.issued_at).toLocaleDateString()
      : "—";

    printWindow.document
      .write(`<!doctype html><html><head><title>Certificate ${certificateId}</title>
      <style>
        body{font-family:Georgia,serif;display:flex;justify-content:center;align-items:center;min-height:100vh;margin:0;background:#f5f5f0}
        .certificate{border:3px solid #2D5A3F;padding:60px;max-width:750px;text-align:center;background:#fff}
        .name{font-size:38px;font-weight:700;margin:10px 0}.course{font-size:22px;font-weight:700;color:#2D5A3F;margin:10px 0}
        .footer{font-size:12px;color:#6B7280;margin-top:30px;border-top:1px solid #e5e7eb;padding-top:20px}
      </style></head><body><main class="certificate">
        <p style="font-size:48px">🎓</p><p>Certificate of Completion</p>
        <p>This certifies that</p><p class="name">${userName}</p>
        <p>has successfully completed</p><p class="course">${courseTitle}</p>
        <footer class="footer"><p>Issued ${issuedDate}</p><p>Certificate ID: <strong>${certificateId}</strong></p>
        <p>TechBridge Skills Hub</p></footer>
      </main><script>window.print()</script></body></html>`);
    printWindow.document.close();
  };

  const formatDate = (value: string) => (value ? new Date(value).toLocaleDateString() : "—");

  return (
    <div className="mx-auto max-w-7xl space-y-6 px-4 pb-20 sm:px-6 lg:px-8">
      {toast && (
        <div
          role="status"
          className={`fixed right-5 top-5 z-50 rounded-xl px-4 py-3 text-sm text-white shadow-lg ${
            toast.success ? "bg-green-600" : "bg-red-600"
          }`}
        >
          {toast.message}
        </div>
      )}

      <header className="flex flex-col justify-between gap-4 pt-2 sm:flex-row sm:items-center">
        <div>
          <h1 className="flex items-center gap-3 text-2xl font-bold text-gray-900 dark:text-white">
            <Award className="h-7 w-7 text-blue-600 dark:text-blue-400" />
            Certificates
          </h1>
          <p className="mt-1 text-sm text-gray-500 dark:text-gray-400">
            {total.toLocaleString()} issued · certificate IDs are used for verification
          </p>
        </div>
        <div className="flex flex-wrap gap-2">
          <button
            type="button"
            onClick={() => {
              setModal("verify");
              setVerifiedCertificate(null);
              setVerifyError(null);
            }}
            className="inline-flex items-center gap-2 rounded-xl border border-gray-300 px-4 py-2 text-sm font-medium text-gray-700 hover:bg-gray-50 dark:border-gray-600 dark:text-gray-300 dark:hover:bg-gray-700"
          >
            <Shield size={16} /> Verify ID
          </button>
          <button
            type="button"
            onClick={openIssueModal}
            className="inline-flex items-center gap-2 rounded-xl bg-blue-600 px-4 py-2 text-sm font-semibold text-white hover:bg-blue-700"
          >
            <Plus size={16} /> Issue Certificate
          </button>
        </div>
      </header>

      <div className="rounded-xl border border-blue-200 bg-blue-50 p-4 text-sm text-blue-800 dark:border-blue-800 dark:bg-blue-900/20 dark:text-blue-300">
        Certificates can be issued only after the learner completes every course lesson. The current
        LMS schema does not support revocation or deletion.
      </div>

      {error && (
        <div
          role="alert"
          className="rounded-xl border border-red-200 bg-red-50 p-4 text-sm text-red-700 dark:border-red-800 dark:bg-red-900/20 dark:text-red-400"
        >
          {error}
        </div>
      )}

      <section className="overflow-hidden rounded-xl border border-gray-200 bg-white shadow-sm dark:border-gray-700 dark:bg-gray-800">
        <div className="flex items-center justify-between border-b border-gray-200 p-4 dark:border-gray-700">
          <h2 className="font-semibold text-gray-900 dark:text-white">Issued certificates</h2>
          <button
            type="button"
            onClick={() => void loadCertificates()}
            disabled={busy}
            className="inline-flex items-center gap-2 rounded-lg border border-gray-300 px-3 py-1.5 text-sm text-gray-700 disabled:opacity-50 dark:border-gray-600 dark:text-gray-300"
          >
            <RefreshCw size={15} className={busy ? "animate-spin" : ""} /> Refresh
          </button>
        </div>
        {busy ? (
          <div className="p-2">
            <PageSkeleton variant="rows" rows={5} columns={6} />
          </div>
        ) : certificates.length === 0 ? (
          <div className="p-12 text-center">
            <Award className="mx-auto mb-3 h-12 w-12 text-gray-300 dark:text-gray-600" />
            <p className="text-sm text-gray-500 dark:text-gray-400">No issued certificates yet.</p>
          </div>
        ) : (
          <>
            <div className="overflow-x-auto">
              <table className="w-full text-sm">
                <thead className="bg-gray-50 text-left text-xs uppercase text-gray-500 dark:bg-gray-700/50 dark:text-gray-400">
                  <tr>
                    <th className="px-4 py-3">Certificate ID</th>
                    <th className="px-4 py-3">Learner</th>
                    <th className="px-4 py-3">Course</th>
                    <th className="px-4 py-3">Issued</th>
                    <th className="px-4 py-3">Status</th>
                    <th className="px-4 py-3">Actions</th>
                  </tr>
                </thead>
                <tbody>
                  {certificates.map((certificate) => (
                    <tr
                      key={certificate.id}
                      className="border-t border-gray-100 dark:border-gray-700"
                    >
                      <td
                        className="max-w-[190px] truncate px-4 py-3 font-mono text-xs text-blue-700 dark:text-blue-300"
                        title={certificate.id}
                      >
                        {certificate.id}
                      </td>
                      <td className="px-4 py-3">
                        <div className="font-medium text-gray-900 dark:text-white">
                          {certificate.user_name}
                        </div>
                        <div className="text-xs text-gray-500">{certificate.user_email || "—"}</div>
                      </td>
                      <td className="px-4 py-3 text-gray-700 dark:text-gray-300">
                        {certificate.course_title}
                      </td>
                      <td className="px-4 py-3 text-gray-500 dark:text-gray-400">
                        {formatDate(certificate.issued_at)}
                      </td>
                      <td className="px-4 py-3">
                        <span className="inline-flex items-center gap-1 rounded-full bg-green-100 px-2.5 py-1 text-xs text-green-700 dark:bg-green-900/30 dark:text-green-400">
                          <CheckCircle size={13} /> Issued
                        </span>
                      </td>
                      <td className="px-4 py-3">
                        <button
                          type="button"
                          title="Print certificate"
                          onClick={() => downloadCertificate(certificate)}
                          className="rounded-lg p-2 text-gray-500 hover:bg-gray-100 hover:text-blue-600 dark:hover:bg-gray-700"
                        >
                          <Download size={16} />
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
            <footer className="flex items-center justify-between gap-3 border-t border-gray-200 bg-gray-50 px-4 py-3 dark:border-gray-700 dark:bg-gray-700/30">
              <p className="text-xs text-gray-500 dark:text-gray-400">
                Showing {Math.min((page - 1) * pageSize + 1, total)}–
                {Math.min(page * pageSize, total)} of {total}
              </p>
              <div className="flex gap-2">
                <button
                  type="button"
                  onClick={() => setPage((current) => Math.max(1, current - 1))}
                  disabled={page === 1}
                  className="rounded-lg border border-gray-300 px-2 py-1 disabled:opacity-40 dark:border-gray-600"
                  aria-label="Previous page"
                >
                  <ChevronLeft size={16} />
                </button>
                <button
                  type="button"
                  onClick={() => setPage((current) => current + 1)}
                  disabled={page * pageSize >= total}
                  className="rounded-lg border border-gray-300 px-2 py-1 disabled:opacity-40 dark:border-gray-600"
                  aria-label="Next page"
                >
                  <ChevronRight size={16} />
                </button>
              </div>
            </footer>
          </>
        )}
      </section>

      {modal === "verify" && (
        <Modal title="Verify certificate" onClose={() => setModal(null)}>
          <div className="space-y-4">
            <p className="text-sm text-gray-600 dark:text-gray-300">
              Enter the certificate UUID shown in the certificate list.
            </p>
            <div className="flex flex-col gap-2 sm:flex-row">
              <input
                value={verifyId}
                onChange={(event) => setVerifyId(event.target.value)}
                onKeyDown={(event) => {
                  if (event.key === "Enter") void verifyCertificate();
                }}
                placeholder="Certificate UUID"
                className="min-w-0 flex-1 rounded-lg border border-gray-300 bg-white px-3 py-2 text-sm text-gray-900 dark:border-gray-600 dark:bg-gray-800 dark:text-white"
              />
              <button
                type="button"
                onClick={() => void verifyCertificate()}
                disabled={verifyBusy || !verifyId.trim()}
                className="rounded-lg bg-blue-600 px-4 py-2 text-sm font-semibold text-white disabled:opacity-50"
              >
                {verifyBusy ? "Checking..." : "Verify"}
              </button>
            </div>
            {verifyError && (
              <p role="alert" className="text-sm text-red-600">
                {verifyError}
              </p>
            )}
            {verifiedCertificate && (
              <div className="rounded-xl border border-green-200 bg-green-50 p-4 text-sm text-green-800 dark:border-green-800 dark:bg-green-900/20 dark:text-green-300">
                <p className="font-semibold">Certificate found</p>
                <p>
                  {verifiedCertificate.user_name} · {verifiedCertificate.course_title}
                </p>
                <p className="mt-1 font-mono text-xs">{verifiedCertificate.id}</p>
              </div>
            )}
          </div>
        </Modal>
      )}

      {modal === "issue" && (
        <Modal title="Issue completion certificate" onClose={() => setModal(null)}>
          <div className="space-y-4">
            <p className="text-sm text-gray-600 dark:text-gray-300">
              The LMS validates course completion before issuing a certificate. Search by learner
              name or email to find accounts outside the initial list.
            </p>
            <label className="block space-y-1.5">
              <span className="text-xs font-semibold text-gray-700 dark:text-gray-300">
                Search students
              </span>
              <span className="relative block">
                <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-gray-400" />
                <input
                  value={studentSearch}
                  onChange={(event) => setStudentSearch(event.target.value)}
                  placeholder="Name or email"
                  className="w-full rounded-lg border border-gray-300 bg-white py-2 pl-9 pr-3 text-sm text-gray-900 dark:border-gray-600 dark:bg-gray-800 dark:text-white"
                />
              </span>
            </label>
            <label className="block space-y-1.5">
              <span className="text-xs font-semibold text-gray-700 dark:text-gray-300">
                Student
              </span>
              <select
                value={issueForm.user_id}
                onChange={(event) =>
                  setIssueForm((current) => ({ ...current, user_id: event.target.value }))
                }
                disabled={loadingOptions}
                className="w-full rounded-lg border border-gray-300 bg-white px-3 py-2 text-sm text-gray-900 dark:border-gray-600 dark:bg-gray-800 dark:text-white"
              >
                <option value="">Select a student</option>
                {users.map((user) => {
                  const name =
                    [user.first_name, user.second_name].filter(Boolean).join(" ") ||
                    user.email ||
                    "Student";
                  return (
                    <option key={user.id} value={user.id}>
                      {name} ({user.email || "no email"})
                    </option>
                  );
                })}
              </select>
            </label>
            <label className="block space-y-1.5">
              <span className="text-xs font-semibold text-gray-700 dark:text-gray-300">
                Published course
              </span>
              <select
                value={issueForm.course_id}
                onChange={(event) =>
                  setIssueForm((current) => ({ ...current, course_id: event.target.value }))
                }
                disabled={loadingOptions}
                className="w-full rounded-lg border border-gray-300 bg-white px-3 py-2 text-sm text-gray-900 dark:border-gray-600 dark:bg-gray-800 dark:text-white"
              >
                <option value="">Select a course</option>
                {courses.map((course) => (
                  <option key={course.id} value={course.id}>
                    {course.title}
                  </option>
                ))}
              </select>
            </label>
            {loadingOptions && (
              <p className="text-xs text-gray-500">Loading students and courses...</p>
            )}
            {optionsError && (
              <div
                role="alert"
                className="rounded-lg bg-red-50 p-3 text-sm text-red-700 dark:bg-red-900/20 dark:text-red-400"
              >
                <AlertCircle className="mr-1 inline h-4 w-4" /> {optionsError}
              </div>
            )}
            {!loadingOptions && users.length === 0 && !optionsError && (
              <p className="text-xs text-amber-700 dark:text-amber-300">
                No matching students found.
              </p>
            )}
            {!loadingOptions && courses.length === 0 && !optionsError && (
              <p className="text-xs text-amber-700 dark:text-amber-300">
                No published courses are available.
              </p>
            )}
            <div className="flex justify-end gap-2 pt-2">
              <button
                type="button"
                onClick={() => setModal(null)}
                className="rounded-lg border border-gray-300 px-4 py-2 text-sm text-gray-700 dark:border-gray-600 dark:text-gray-300"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={() => void issueCertificate()}
                disabled={issueBusy || loadingOptions || !issueForm.user_id || !issueForm.course_id}
                className="rounded-lg bg-blue-600 px-4 py-2 text-sm font-semibold text-white disabled:opacity-50"
              >
                {issueBusy ? "Issuing..." : "Issue certificate"}
              </button>
            </div>
          </div>
        </Modal>
      )}
    </div>
  );
}
