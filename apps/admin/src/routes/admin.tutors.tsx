import { createFileRoute } from "@tanstack/react-router";
import { Skeleton } from "@/components/ui/skeleton";
import {
  Eye,
  Search,
  RefreshCw,
  Users,
  Mail,
  Calendar,
  ChevronLeft,
  ChevronRight,
  X,
} from "lucide-react";
import { useEffect, useState, useCallback } from "react";
import { getAdminUsers, type AdminDirectoryUser } from "@/lib/api";

export const Route = createFileRoute("/admin/tutors")({
  component: AdminTutors,
});

// ===================== TYPES =====================

interface Tutor {
  id: string;
  name: string;
  email: string | null;
  bio: string | null;
  joined: string;
}

// ===================== COMPONENTS =====================

// Modal Component
interface ModalProps {
  title: string;
  onClose: () => void;
  children: React.ReactNode;
}

function Modal({ title, onClose, children }: ModalProps) {
  return (
    <div
      className="fixed inset-0 bg-black/50 backdrop-blur-sm z-50 flex items-end sm:items-center justify-center p-2 sm:p-4"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div className="bg-white dark:bg-gray-800 rounded-t-2xl sm:rounded-2xl w-full max-w-2xl max-h-[95vh] sm:max-h-[90vh] overflow-y-auto shadow-2xl transform transition-all duration-300 scale-100 mt-auto sm:mt-0">
        <div className="flex items-center justify-between p-4 sm:p-5 border-b border-gray-200 dark:border-gray-700 sticky top-0 bg-white dark:bg-gray-800 z-10 rounded-t-2xl">
          <h2 className="text-base sm:text-lg font-semibold text-gray-900 dark:text-white">
            {title}
          </h2>
          <button
            onClick={onClose}
            className="p-1 rounded-lg hover:bg-gray-100 dark:hover:bg-gray-700 transition-colors text-gray-400 hover:text-gray-600 dark:hover:text-gray-300"
          >
            <X size={20} />
          </button>
        </div>
        <div className="p-4 sm:p-6">{children}</div>
      </div>
    </div>
  );
}

// Tutor Row Component
interface TutorRowProps {
  tutor: Tutor;
  onViewProfile: (tutor: Tutor) => void;
}

function TutorRow({ tutor, onViewProfile }: TutorRowProps) {
  const getInitials = (name: string) => {
    if (!name) return "T";
    return name
      .split(" ")
      .map((n) => n[0])
      .join("")
      .toUpperCase()
      .slice(0, 2);
  };

  const initials = getInitials(tutor.name);
  const joinedDate = tutor.joined
    ? new Date(tutor.joined).toLocaleDateString("en-US", {
        month: "short",
        day: "numeric",
        year: "numeric",
      })
    : "—";

  return (
    <tr className="border-b border-gray-100 transition-colors duration-150 hover:bg-gray-50 dark:border-gray-700/50 dark:hover:bg-gray-700/50">
      <td className="px-3 py-3 sm:px-4 sm:py-4">
        <div className="flex items-center gap-3">
          <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-blue-100 text-xs font-bold text-blue-700 dark:bg-blue-900/30 dark:text-blue-400 sm:h-10 sm:w-10 sm:text-sm">
            {initials}
          </div>
          <div className="min-w-0">
            <p className="truncate text-sm font-medium text-gray-900 dark:text-white">
              {tutor.name || "Unnamed Tutor"}
            </p>
            <p className="truncate text-xs text-gray-500 dark:text-gray-400 sm:hidden">
              {tutor.email || "—"}
            </p>
          </div>
        </div>
      </td>
      <td className="hidden px-3 py-3 sm:table-cell sm:px-4 sm:py-4">
        <p className="max-w-[150px] truncate text-sm text-gray-600 dark:text-gray-300">
          {tutor.email || "—"}
        </p>
      </td>
      <td className="hidden px-3 py-3 sm:px-4 sm:py-4 md:table-cell">
        <span className="inline-flex items-center rounded-full bg-blue-100 px-2.5 py-1 text-xs font-medium text-blue-700 dark:bg-blue-900/30 dark:text-blue-400">
          <span className="mr-1.5 h-1.5 w-1.5 rounded-full bg-blue-500" />
          Tutor
        </span>
      </td>
      <td className="hidden px-3 py-3 sm:px-4 sm:py-4 xl:table-cell">
        <div className="flex items-center gap-1.5 text-sm text-gray-500 dark:text-gray-400">
          <Calendar className="h-3.5 w-3.5" />
          {joinedDate}
        </div>
      </td>
      <td className="px-3 py-3 sm:px-4 sm:py-4">
        <div className="flex items-center gap-1">
          <button
            type="button"
            onClick={() => onViewProfile(tutor)}
            className="rounded-lg p-1.5 text-gray-400 transition-colors hover:bg-gray-100 hover:text-blue-600 dark:hover:bg-gray-700 dark:hover:text-blue-400"
            title="View Details"
            aria-label={`View ${tutor.name || "tutor"} details`}
          >
            <Eye size={16} />
          </button>
        </div>
      </td>
    </tr>
  );
}

// ===================== MAIN COMPONENT =====================

function AdminTutors() {
  const [tutors, setTutors] = useState<Tutor[]>([]);
  const [total, setTotal] = useState(0);
  const [busy, setBusy] = useState(true);
  const [search, setSearch] = useState("");
  const [page, setPage] = useState(1);
  const [error, setError] = useState<string | null>(null);
  const [selectedTutor, setSelectedTutor] = useState<Tutor | null>(null);
  const [showProfileModal, setShowProfileModal] = useState(false);

  const loadTutors = useCallback(async () => {
    setBusy(true);
    setError(null);
    try {
      const response = await getAdminUsers({
        role: "tutor",
        search: search.trim() || undefined,
        limit: 50,
        offset: (page - 1) * 50,
      });
      setTutors(
        response.results.map((user: AdminDirectoryUser) => {
          const name = [user.first_name, user.second_name].filter(Boolean).join(" ");
          return {
            id: user.id,
            name: name || user.email || "Unnamed tutor",
            email: user.email,
            bio: user.bio,
            joined: user.created_at,
          };
        }),
      );
      setTotal(response.total);
    } catch (err) {
      console.error("Error loading tutors:", err);
      setError(err instanceof Error ? err.message : "Failed to load tutors");
    } finally {
      setBusy(false);
    }
  }, [page, search]);

  useEffect(() => {
    const timer = setTimeout(() => {
      void loadTutors();
    }, 400);
    return () => clearTimeout(timer);
  }, [loadTutors]);

  const handleViewProfile = (tutor: Tutor) => {
    setSelectedTutor(tutor);
    setShowProfileModal(true);
  };

  return (
    <div className="mx-auto max-w-7xl space-y-6 px-4 sm:px-6 md:space-y-8 lg:px-8">
      {/* Header */}
      <div className="flex flex-col justify-between gap-4 pt-2 sm:flex-row sm:items-center">
        <div>
          <h1 className="text-2xl font-bold text-gray-900 dark:text-white sm:text-3xl">Tutors</h1>
          <p className="mt-1 text-sm text-gray-500 dark:text-gray-400">
            {total} tutors registered on the platform
          </p>
        </div>
        <div className="flex gap-2 sm:gap-3">
          <button
            type="button"
            onClick={() => void loadTutors()}
            className="inline-flex items-center gap-2 rounded-xl border border-gray-300 bg-white px-3 py-2 text-sm font-medium text-gray-700 transition-colors hover:bg-gray-50 dark:border-gray-600 dark:bg-gray-800 dark:text-gray-300 dark:hover:bg-gray-700 sm:px-4"
          >
            <RefreshCw size={16} className={busy ? "animate-spin" : ""} />
            <span className="hidden sm:inline">Refresh</span>
          </button>
          <span className="inline-flex items-center rounded-xl bg-gray-100 px-3 py-2 text-sm text-gray-600 dark:bg-gray-700 dark:text-gray-300">
            Read-only directory
          </span>
        </div>
      </div>

      {error && (
        <div
          role="alert"
          className="rounded-xl border border-red-200 bg-red-50 p-4 text-sm text-red-700 dark:border-red-800 dark:bg-red-900/20 dark:text-red-400"
        >
          {error}
        </div>
      )}

      {/* Search */}
      <div className="rounded-xl border border-gray-200 bg-white p-4 shadow-sm dark:border-gray-700 dark:bg-gray-800">
        <div className="relative max-w-md">
          <Search
            size={16}
            className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400 dark:text-gray-500"
          />
          <input
            type="text"
            placeholder="Search by name or email…"
            value={search}
            onChange={(e) => {
              setSearch(e.target.value);
              setPage(1);
            }}
            className="w-full rounded-xl border border-gray-300 bg-white py-2.5 pl-10 pr-4 text-sm text-gray-900 outline-none transition-all placeholder:text-gray-400 focus:border-blue-500 focus:ring-2 focus:ring-blue-500 dark:border-gray-600 dark:bg-gray-800 dark:text-white dark:placeholder:text-gray-500"
          />
        </div>
      </div>

      {/* Table */}
      <div className="overflow-hidden rounded-xl border border-gray-200 bg-white shadow-sm dark:border-gray-700 dark:bg-gray-800">
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead>
              <tr className="border-b border-gray-200 bg-gray-50 dark:border-gray-700 dark:bg-gray-700/50">
                <th className="px-3 py-3 text-left text-xs font-semibold uppercase tracking-wider text-gray-500 dark:text-gray-400 sm:px-4 sm:py-4">
                  Tutor
                </th>
                <th className="hidden px-3 py-3 text-left text-xs font-semibold uppercase tracking-wider text-gray-500 dark:text-gray-400 sm:table-cell sm:px-4 sm:py-4">
                  Email
                </th>
                <th className="hidden px-3 py-3 text-left text-xs font-semibold uppercase tracking-wider text-gray-500 dark:text-gray-400 sm:px-4 sm:py-4 md:table-cell">
                  Role
                </th>
                <th className="hidden px-3 py-3 text-left text-xs font-semibold uppercase tracking-wider text-gray-500 dark:text-gray-400 sm:px-4 sm:py-4 xl:table-cell">
                  Joined
                </th>
                <th className="px-3 py-3 text-left text-xs font-semibold uppercase tracking-wider text-gray-500 dark:text-gray-400 sm:px-4 sm:py-4">
                  Actions
                </th>
              </tr>
            </thead>
            <tbody>
              {busy ? (
                <tr role="status" aria-busy="true">
                  <td colSpan={5} className="p-0">
                    <span className="sr-only">Loading tutors...</span>
                    <div className="divide-y divide-gray-100 dark:divide-gray-700">
                      {[0, 1, 2, 3, 4].map((row) => (
                        <div
                          key={row}
                          className="grid items-center gap-4 px-3 py-4 sm:grid-cols-[1.4fr_1.5fr_1fr_1fr_auto] sm:px-4"
                        >
                          <div className="flex items-center gap-3">
                            <Skeleton className="h-9 w-9 shrink-0 rounded-full" />
                            <Skeleton className="h-4 w-32 max-w-full" />
                          </div>
                          <Skeleton className="hidden h-4 w-40 max-w-full sm:block" />
                          <Skeleton className="hidden h-4 w-20 md:block" />
                          <Skeleton className="hidden h-4 w-24 xl:block" />
                          <Skeleton className="h-8 w-16 justify-self-end rounded-lg" />
                        </div>
                      ))}
                    </div>
                  </td>
                </tr>
              ) : tutors.length === 0 ? (
                <tr>
                  <td colSpan={5} className="py-12 text-center">
                    <Users className="mx-auto mb-3 h-12 w-12 text-gray-300 dark:text-gray-600" />
                    <p className="text-sm text-gray-500 dark:text-gray-400">No tutors found</p>
                    <p className="mt-1 text-xs text-gray-400 dark:text-gray-500">
                      Try adjusting your search
                    </p>
                  </td>
                </tr>
              ) : (
                tutors.map((tutor) => (
                  <TutorRow key={tutor.id} tutor={tutor} onViewProfile={handleViewProfile} />
                ))
              )}
            </tbody>
          </table>
        </div>

        {!busy && tutors.length > 0 && (
          <div className="border-t border-gray-200 bg-gray-50 px-4 py-3 dark:border-gray-700 dark:bg-gray-700/30">
            <div className="flex items-center justify-between gap-3">
              <p className="text-xs text-gray-500 dark:text-gray-400">
                Showing {Math.min((page - 1) * 50 + 1, total)}–{Math.min(page * 50, total)} of{" "}
                {total} tutors
              </p>
              <div className="flex gap-2">
                <button
                  type="button"
                  onClick={() => setPage((current) => Math.max(1, current - 1))}
                  disabled={page === 1}
                  className="rounded-lg border border-gray-300 px-2 py-1 text-xs disabled:opacity-40 dark:border-gray-600"
                >
                  <ChevronLeft size={16} />
                </button>
                <button
                  type="button"
                  onClick={() => setPage((current) => current + 1)}
                  disabled={page * 50 >= total}
                  className="rounded-lg border border-gray-300 px-2 py-1 text-xs disabled:opacity-40 dark:border-gray-600"
                >
                  <ChevronRight size={16} />
                </button>
              </div>
            </div>
          </div>
        )}
      </div>

      {/* View Profile Modal - Mobile Optimized */}
      {showProfileModal && selectedTutor && (
        <Modal title="Tutor Profile" onClose={() => setShowProfileModal(false)}>
          <div className="space-y-4 sm:space-y-6">
            {/* Profile Header - Mobile Optimized */}
            <div className="flex items-center gap-3 sm:gap-4 pb-3 sm:pb-4 border-b border-gray-200 dark:border-gray-700">
              <div className="w-12 h-12 sm:w-16 sm:h-16 rounded-full bg-blue-100 dark:bg-blue-900/30 flex items-center justify-center text-base sm:text-xl font-bold text-blue-700 dark:text-blue-400">
                {selectedTutor.name
                  ?.split(" ")
                  .map((n) => n[0])
                  .join("")
                  .toUpperCase()
                  .slice(0, 2) || "T"}
              </div>
              <div className="flex-1 min-w-0">
                <div className="flex flex-wrap items-center gap-1.5 sm:gap-2">
                  <h3 className="text-sm sm:text-lg font-bold truncate text-gray-900 dark:text-white">
                    {selectedTutor.name || "Unnamed Tutor"}
                  </h3>
                  <span className="shrink-0 rounded-full bg-blue-100 px-2 py-0.5 text-[8px] font-medium text-blue-700 dark:bg-blue-900/30 dark:text-blue-400">
                    Tutor
                  </span>
                </div>
                <p className="text-xs sm:text-sm text-gray-500 dark:text-gray-400 truncate">
                  {selectedTutor.email || "No email on profile"}
                </p>
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 sm:gap-3">
              <div className="flex items-center gap-2 sm:gap-3 p-2 sm:p-3 bg-gray-50 dark:bg-gray-700/50 rounded-xl">
                <Mail className="h-4 w-4 sm:h-5 sm:w-5 text-blue-500 dark:text-blue-400" />
                <div className="min-w-0">
                  <div className="text-[10px] sm:text-xs text-gray-500 dark:text-gray-400">
                    Email
                  </div>
                  <div className="text-xs sm:text-sm font-medium text-gray-900 dark:text-white truncate">
                    {selectedTutor.email || "Not provided"}
                  </div>
                </div>
              </div>
              <div className="flex items-center gap-2 sm:gap-3 p-2 sm:p-3 bg-gray-50 dark:bg-gray-700/50 rounded-xl">
                <Calendar className="h-4 w-4 sm:h-5 sm:w-5 text-orange-500 dark:text-orange-400" />
                <div className="min-w-0">
                  <div className="text-[10px] sm:text-xs text-gray-500 dark:text-gray-400">
                    Joined
                  </div>
                  <div className="text-xs sm:text-sm font-medium text-gray-900 dark:text-white">
                    {selectedTutor.joined
                      ? new Date(selectedTutor.joined).toLocaleDateString()
                      : "Not available"}
                  </div>
                </div>
              </div>
            </div>

            <div className="rounded-xl bg-gray-50 p-3 text-sm text-gray-700 dark:bg-gray-700/50 dark:text-gray-300">
              <p className="mb-1 text-xs font-medium text-gray-500 dark:text-gray-400">
                Profile summary
              </p>
              {selectedTutor.bio || "No profile summary provided."}
            </div>

            {/* Close Button */}
            <div className="pt-3 sm:pt-4 border-t border-gray-200 dark:border-gray-700">
              <button
                onClick={() => setShowProfileModal(false)}
                className="w-full inline-flex items-center justify-center gap-1 rounded-xl bg-blue-600 hover:bg-blue-700 dark:bg-blue-500 dark:hover:bg-blue-600 py-2 sm:py-2.5 text-xs sm:text-sm font-medium text-white transition-colors shadow-sm"
              >
                Close Profile
              </button>
            </div>
          </div>
        </Modal>
      )}

      {/* Custom CSS for animations and mobile optimizations */}
      <style>{`
        /* Mobile responsive breakpoints */
        @media (max-width: 480px) {
          .xs\\:inline { display: inline; }
          .xs\\:hidden { display: none; }
        }
        
        @media (min-width: 481px) {
          .xs\\:inline { display: none; }
          .xs\\:hidden { display: inline; }
        }

        @keyframes slide-in {
          from {
            transform: translateX(100%);
            opacity: 0;
          }
          to {
            transform: translateX(0);
            opacity: 1;
          }
        }
        .animate-slide-in {
          animation: slide-in 0.3s ease-out;
        }
        @keyframes spin {
          to { transform: rotate(360deg); }
        }
        .animate-spin {
          animation: spin 0.8s linear infinite;
        }

        /* Better touch targets on mobile */
        @media (max-width: 640px) {
          button, 
          input,
          .touch-target {
            min-height: 44px;
          }
        }
      `}</style>
    </div>
  );
}
