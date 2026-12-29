// apps/student/src/routes/student.certificates.tsx
import { createFileRoute, Link } from "@tanstack/react-router";
import { Award, Download, Share2, ExternalLink, Check, Sparkles, Users, Clock } from "lucide-react";
import { useEffect, useState } from "react";
import {
  checkCertificateDownloadAccess,
  getMyCertificates,
  getCertificateBranding,
  getCertificateQrUrl,
  getMe,
  getPaymentStatus,
  initiatePayment,
} from "@/lib/api";
import type { Certificate } from "@/lib/api";
import { StudentPageSkeleton } from "@/components/student-page-skeleton";
import {
  buildCertificateDocument,
  certificateStyles,
  normalizeCertificateTemplate,
  renderCertificateMarkup,
  emptyCertificateBranding,
  type CertificateBranding,
} from "@/lib/certificate-designs";

export const Route = createFileRoute("/student/certificates")({
  component: Certificates,
  pendingComponent: () => <StudentPageSkeleton variant="certificates" />,
});

// Certificate with additional fields
interface ExtendedCertificate extends Certificate {
  student_name?: string;
  recipient_name?: string;
}

const BGCSS = [
  "from-amber-50 to-amber-100/50",
  "from-blue-50 to-blue-100/50",
  "from-emerald-50 to-emerald-100/50",
  "from-purple-50 to-purple-100/50",
  "from-rose-50 to-rose-100/50",
  "from-cyan-50 to-cyan-100/50",
];

function Certificates() {
  const [certificates, setCertificates] = useState<ExtendedCertificate[]>([]);
  const [user, setUser] = useState<any>(null);
  const [branding, setBranding] = useState<CertificateBranding>(emptyCertificateBranding);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [downloadError, setDownloadError] = useState<string | null>(null);
  const [paymentTarget, setPaymentTarget] = useState<ExtendedCertificate | null>(null);
  const [paymentMethod, setPaymentMethod] = useState<"mobile_money" | "card">("mobile_money");
  const [phoneNumber, setPhoneNumber] = useState("");
  const [payerEmail, setPayerEmail] = useState("");
  const [paymentReference, setPaymentReference] = useState<string | null>(null);
  const [paymentStatus, setPaymentStatus] = useState<string | null>(null);
  const [paymentError, setPaymentError] = useState<string | null>(null);
  const [paymentLoading, setPaymentLoading] = useState(false);

  const refreshCertificates = async () => {
    const refreshed = await getMyCertificates();
    setCertificates(refreshed);
  };

  useEffect(() => {
    const loadData = async () => {
      setIsLoading(true);
      setError(null);
      try {
        const [certificateList, userData, certificateBranding] = await Promise.all([
          getMyCertificates(),
          getMe().catch(() => null),
          getCertificateBranding(),
        ]);
        setBranding(certificateBranding);
        const certificatesWithTemplates = Array.isArray(certificateList) ? certificateList : [];
        setCertificates(certificatesWithTemplates);
        setUser(userData);
      } catch (err) {
        console.error("Failed to load certificates:", err);
        setError("Could not load certificates. Please try again.");
        setCertificates([]);
      } finally {
        setIsLoading(false);
      }
    };
    loadData();
  }, []);

  const formatDate = (dateString: string) => {
    if (!dateString) return "Recent";
    try {
      return new Date(dateString).toLocaleDateString("en-US", {
        month: "short",
        year: "numeric",
      });
    } catch {
      return dateString;
    }
  };

  const handleDownload = async (cert: ExtendedCertificate) => {
    setDownloadError(null);
    try {
      await checkCertificateDownloadAccess(cert.id);
    } catch (cause) {
      setDownloadError(
        cause instanceof Error ? cause.message : "Certificate download access could not be verified.",
      );
      return;
    }
    const w = window.open("", "_blank");
    if (!w) {
      window.alert("Allow pop-ups to open the A4 certificate for download.");
      return;
    }
    const issuedAt = cert.issuedAt || cert.issued || new Date().toISOString();
    const issuedDate = new Date(issuedAt);
    const date = Number.isNaN(issuedDate.getTime())
      ? formatDate(issuedAt)
      : new Intl.DateTimeFormat(undefined, {
          day: "numeric",
          month: "long",
          year: "numeric",
        }).format(issuedDate);
    const html = buildCertificateDocument({
      template: normalizeCertificateTemplate(cert.certificateTemplateId),
      studentName:
        cert.userName || cert.student_name || cert.recipient_name || userName || "Learner",
      courseName: cert.title || "Course",
      date,
      year: String(
        Number.isNaN(issuedDate.getTime()) ? new Date().getFullYear() : issuedDate.getFullYear(),
      ),
      certificateId: cert.credentialId || cert.id,
      branding,
      verificationQrUrl: getCertificateQrUrl(cert.id),
    });
    w.document.open();
    w.document.write(html);
    w.document.close();
  };

  const startCertificatePayment = async () => {
    if (!paymentTarget) return;
    setPaymentLoading(true);
    setPaymentError(null);
    try {
      const result = await initiatePayment("makypay", {
        course_id: paymentTarget.courseId,
        purpose: "certificate",
        method: paymentMethod,
        ...(paymentMethod === "mobile_money"
          ? { phone_number: phoneNumber.trim() }
          : { email: payerEmail.trim() }),
      });
      if (typeof result?.payment?.reference !== "string") {
        throw new Error("The payment service did not return a payment reference.");
      }
      if (typeof result.redirect_url === "string" && result.redirect_url) {
        window.location.assign(result.redirect_url);
        return;
      }
      setPaymentReference(result.payment.reference);
      setPaymentStatus(String(result.payment.status ?? "pending"));
    } catch (cause) {
      setPaymentError(cause instanceof Error ? cause.message : "Could not start certificate payment.");
    } finally {
      setPaymentLoading(false);
    }
  };

  const refreshCertificatePayment = async () => {
    if (!paymentReference) return;
    setPaymentLoading(true);
    setPaymentError(null);
    try {
      const result = await getPaymentStatus(paymentReference);
      const status = String(result?.payment?.status ?? "pending");
      setPaymentStatus(status);
      if (status === "completed") {
        await refreshCertificates();
      }
    } catch (cause) {
      setPaymentError(cause instanceof Error ? cause.message : "Could not check payment status.");
    } finally {
      setPaymentLoading(false);
    }
  };

  const handleShare = async (cert: ExtendedCertificate) => {
    const title = cert.title || "Certificate";
    const id = cert.credentialId || cert.number || "TBS-2024";
    const text = `I earned a TechBridge certificate in "${title}"! ID: ${id}`;

    if (navigator.share) {
      try {
        await navigator.share({
          title: "My Certificate",
          text,
        });
      } catch (e) {
        // User cancelled
      }
    } else {
      try {
        await navigator.clipboard?.writeText(text);
        // Show success feedback
      } catch {
        // Fallback
      }
    }
  };

  const getUserName = () => {
    if (user?.full_name) return user.full_name;
    if (user?.first_name && user?.second_name) return `${user.first_name} ${user.second_name}`;
    if (user?.first_name) return user.first_name;
    if (user?.username) return user.username;
    return "Learner";
  };

  const userName = getUserName();
  const issuedThisYear = certificates.filter((certificate) => {
    const issuedAt = new Date(certificate.issuedAt ?? certificate.issued);
    return (
      Number.isFinite(issuedAt.getTime()) && issuedAt.getFullYear() === new Date().getFullYear()
    );
  }).length;
  const coursesCertified = new Set(
    certificates.map((certificate) => certificate.courseId).filter(Boolean),
  ).size;

  if (isLoading) {
    return <StudentPageSkeleton variant="certificates" />;
  }

  if (error) {
    return (
      <div className="flex items-center justify-center min-h-[60vh] px-4">
        <div className="text-center max-w-md p-6 bg-red-50 rounded-xl">
          <div className="text-red-500 text-4xl mb-4">⚠️</div>
          <p className="text-gray-700 mb-2">{error}</p>
          <button
            onClick={() => window.location.reload()}
            className="px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition-colors"
          >
            Try again
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-4 sm:space-y-6 lg:space-y-8 p-3 sm:p-4 md:p-6 lg:p-8 max-w-7xl mx-auto">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-3 sm:gap-4">
        <div>
          <h2 className="text-xl sm:text-2xl md:text-3xl font-bold text-gray-900">Certificates</h2>
          <p className="text-xs sm:text-sm text-gray-500 mt-0.5">
            Certificates for completed courses that offer them
          </p>
        </div>
        <div className="flex items-center gap-2">
          <span className="text-[10px] sm:text-xs text-gray-400 bg-gray-100 px-2.5 py-1 rounded-full">
            {certificates.length} certificates
          </span>
        </div>
      </div>

      {/* Stats Cards */}
      {certificates.length > 0 && (
        <div className="grid grid-cols-2 sm:grid-cols-3 gap-2 sm:gap-3 md:gap-4">
          <div className="bg-white rounded-xl border border-gray-200 p-3 sm:p-4 shadow-sm">
            <div className="flex items-center gap-2">
              <div className="p-1.5 rounded-lg bg-blue-50 text-blue-600">
                <Award className="h-3.5 w-3.5 sm:h-4 sm:w-4" />
              </div>
              <div>
                <p className="text-lg sm:text-xl font-bold text-gray-900">{certificates.length}</p>
                <p className="text-[10px] sm:text-xs text-gray-500">Total</p>
              </div>
            </div>
          </div>
          <div className="bg-white rounded-xl border border-gray-200 p-3 sm:p-4 shadow-sm">
            <div className="flex items-center gap-2">
              <div className="p-1.5 rounded-lg bg-emerald-50 text-emerald-600">
                <Clock className="h-3.5 w-3.5 sm:h-4 sm:w-4" />
              </div>
              <div>
                <p className="text-lg sm:text-xl font-bold text-gray-900">{issuedThisYear}</p>
                <p className="text-[10px] sm:text-xs text-gray-500">Issued this year</p>
              </div>
            </div>
          </div>
          <div className="bg-white rounded-xl border border-gray-200 p-3 sm:p-4 shadow-sm">
            <div className="flex items-center gap-2">
              <div className="p-1.5 rounded-lg bg-purple-50 text-purple-600">
                <Users className="h-3.5 w-3.5 sm:h-4 sm:w-4" />
              </div>
              <div>
                <p className="text-lg sm:text-xl font-bold text-gray-900">{coursesCertified}</p>
                <p className="text-[10px] sm:text-xs text-gray-500">Courses certified</p>
              </div>
            </div>
          </div>
        </div>
      )}

      <div className="bg-white rounded-xl sm:rounded-2xl border border-gray-200 p-4 sm:p-5 md:p-6 shadow-sm">
        <p className="text-xs sm:text-sm text-gray-500">
          Certificates are issued automatically after you complete every lesson in a course that
          offers one. They remain available here for you to view, print, or share later.
        </p>
      </div>
      {downloadError && (
        <p role="alert" className="rounded-lg bg-red-50 px-4 py-3 text-sm text-red-700">
          {downloadError}
        </p>
      )}

      {/* Certificate List */}
      {certificates.length === 0 ? (
        <div className="bg-white rounded-xl sm:rounded-2xl border border-gray-200 p-8 sm:p-12 md:p-16 text-center shadow-sm">
          <div className="flex flex-col items-center">
            <div className="w-14 h-14 sm:w-16 sm:h-16 rounded-full bg-gray-100 flex items-center justify-center text-3xl sm:text-4xl mb-3 sm:mb-4">
              🏅
            </div>
            <h3 className="text-base sm:text-lg font-semibold text-gray-900">
              No certificates yet
            </h3>
            <p className="text-xs sm:text-sm text-gray-500 mt-1">
              Complete every lesson in a course that offers a certificate and it will appear here.
            </p>
            <Link
              to="/student/explore"
              className="mt-4 inline-flex items-center gap-1.5 rounded-xl bg-blue-600 px-4 sm:px-6 py-2 sm:py-2.5 text-xs sm:text-sm font-medium text-white hover:bg-blue-700 transition-colors"
            >
              Explore courses
              <ExternalLink className="h-3.5 w-3.5" />
            </Link>
          </div>
        </div>
      ) : (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-4 sm:gap-6">
          {certificates.map((cert, index) => {
            const bgClass = BGCSS[index % BGCSS.length];
            const title = cert.title || "Certificate";
            const name = cert.userName || cert.student_name || cert.recipient_name || userName;
            const issuedAt = cert.issuedAt || cert.issued || new Date().toISOString();
            const issuedDate = new Date(issuedAt);
            const validIssuedDate = Number.isNaN(issuedDate.getTime()) ? new Date() : issuedDate;
            const certificateDate = new Intl.DateTimeFormat(undefined, {
              day: "numeric",
              month: "long",
              year: "numeric",
            }).format(validIssuedDate);

            return (
              <div
                key={cert.id || index}
                className="bg-white rounded-xl sm:rounded-2xl border border-gray-200 overflow-hidden hover:shadow-lg transition-all hover:-translate-y-0.5 active:scale-[0.98] touch-manipulation"
              >
                {/* Certificate Card */}
                <div className={`p-4 sm:p-6 bg-gradient-to-br ${bgClass}`}>
                  <style>{certificateStyles}</style>
                  <div className="overflow-hidden rounded-xl border border-gray-100 bg-white shadow-sm">
                    <div
                      dangerouslySetInnerHTML={{
                        __html: renderCertificateMarkup({
                          template: normalizeCertificateTemplate(cert.certificateTemplateId),
                          studentName: name,
                          courseName: title,
                          date: certificateDate,
                          year: String(validIssuedDate.getFullYear()),
                          certificateId: cert.credentialId || cert.id,
                          verificationQrUrl: getCertificateQrUrl(cert.id),
                          branding,
                        }),
                      }}
                    />
                  </div>
                </div>

                {/* Actions */}
                <div className="flex flex-wrap items-center justify-between gap-2 p-3 sm:p-4 bg-gray-50/50">
                  <div className="flex items-center gap-1.5 text-[10px] sm:text-xs text-emerald-600">
                    <Check className="h-3.5 w-3.5 sm:h-4 sm:w-4" />
                    <span>Issued certificate</span>
                  </div>
                  <div className="flex flex-wrap gap-1.5 sm:gap-2">
                    {cert.certificatePaid || Number(cert.coursePrice) > 0 ? (
                    <button
                      onClick={() => void handleDownload(cert)}
                      className="inline-flex items-center gap-1 rounded-lg border border-gray-200 bg-white px-2.5 sm:px-3 py-1.5 sm:py-2 text-[10px] sm:text-xs font-medium hover:bg-gray-50 transition-colors active:scale-95 touch-manipulation"
                    >
                      <Download className="h-3 w-3" />
                      <span className="hidden xs:inline">Download A4</span>
                    </button>
                    ) : Number(cert.certificatePrice) >= 500 ? (
                      <button
                        type="button"
                        onClick={() => {
                          setPaymentTarget(cert);
                          setPaymentReference(null);
                          setPaymentStatus(null);
                          setPaymentError(null);
                        }}
                        className="rounded-lg bg-blue-600 px-3 py-2 text-xs font-semibold text-white hover:bg-blue-700"
                      >
                        Pay UGX {Number(cert.certificatePrice).toLocaleString()} to download
                      </button>
                    ) : (
                      <span className="text-xs text-amber-700">Certificate fee not set by tutor</span>
                    )}
                    <button
                      onClick={() => handleShare(cert)}
                      className="inline-flex items-center gap-1 rounded-lg border border-gray-200 bg-white px-2.5 sm:px-3 py-1.5 sm:py-2 text-[10px] sm:text-xs font-medium hover:bg-gray-50 transition-colors active:scale-95 touch-manipulation"
                    >
                      <Share2 className="h-3 w-3" />
                      <span className="hidden xs:inline">Share</span>
                    </button>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      )}
      {paymentTarget && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4">
          <section
            role="dialog"
            aria-modal="true"
            aria-labelledby="certificate-payment-title"
            className="w-full max-w-lg space-y-4 rounded-2xl border border-gray-200 bg-white p-5 shadow-xl"
          >
            <div>
              <h2 id="certificate-payment-title" className="text-lg font-semibold">
                Certificate payment
              </h2>
              <p className="mt-1 text-sm text-gray-600">
                {paymentTarget.title}: UGX {Number(paymentTarget.certificatePrice).toLocaleString()}
              </p>
            </div>
            {paymentError && <p role="alert" className="text-sm text-red-700">{paymentError}</p>}
            {paymentReference ? (
              <div className="space-y-3">
                <p role="status" className="text-sm">
                  Payment status: <strong className="capitalize">{paymentStatus}</strong>
                </p>
                {paymentStatus !== "completed" && (
                  <p className="text-sm text-gray-600">Complete the MakyPay prompt, then check payment.</p>
                )}
                <div className="flex gap-2">
                  <button
                    type="button"
                    onClick={() => void refreshCertificatePayment()}
                    disabled={paymentLoading}
                    className="rounded-lg bg-blue-600 px-4 py-2 text-sm font-semibold text-white disabled:opacity-50"
                  >
                    {paymentLoading ? "Checking..." : "Check payment"}
                  </button>
                  <button
                    type="button"
                    onClick={() => setPaymentTarget(null)}
                    className="rounded-lg border px-4 py-2 text-sm"
                  >
                    Close
                  </button>
                </div>
              </div>
            ) : (
              <>
                <fieldset className="space-y-2">
                  <legend className="text-sm font-medium">Payment method</legend>
                  <label className="flex gap-2 text-sm">
                    <input
                      type="radio"
                      checked={paymentMethod === "mobile_money"}
                      onChange={() => setPaymentMethod("mobile_money")}
                    />
                    Mobile Money
                  </label>
                  <label className="flex gap-2 text-sm">
                    <input
                      type="radio"
                      checked={paymentMethod === "card"}
                      onChange={() => setPaymentMethod("card")}
                    />
                    Card
                  </label>
                </fieldset>
                {paymentMethod === "mobile_money" ? (
                  <label className="block space-y-1 text-sm">
                    Uganda mobile number
                    <input
                      type="tel"
                      value={phoneNumber}
                      onChange={(event) => setPhoneNumber(event.target.value)}
                      className="w-full rounded-lg border px-3 py-2"
                    />
                  </label>
                ) : (
                  <label className="block space-y-1 text-sm">
                    Email for secure card checkout
                    <input
                      type="email"
                      value={payerEmail}
                      onChange={(event) => setPayerEmail(event.target.value)}
                      className="w-full rounded-lg border px-3 py-2"
                    />
                  </label>
                )}
                <div className="flex justify-end gap-2">
                  <button
                    type="button"
                    onClick={() => setPaymentTarget(null)}
                    disabled={paymentLoading}
                    className="rounded-lg border px-4 py-2 text-sm"
                  >
                    Cancel
                  </button>
                  <button
                    type="button"
                    onClick={() => void startCertificatePayment()}
                    disabled={
                      paymentLoading ||
                      (paymentMethod === "mobile_money" && !phoneNumber.trim()) ||
                      (paymentMethod === "card" && !payerEmail.trim())
                    }
                    className="rounded-lg bg-blue-600 px-4 py-2 text-sm font-semibold text-white disabled:opacity-50"
                  >
                    {paymentLoading ? "Starting..." : "Pay certificate fee"}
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

export default Certificates;
