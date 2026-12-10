import { createFileRoute } from "@tanstack/react-router";
import { PageSkeleton } from "@/components/ui/page-skeleton";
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

// Tutor Card Component
interface TutorCardProps {
  tutor: Tutor;
  onViewProfile: (tutor: Tutor) => void;
}

function TutorCard({ tutor, onViewProfile }: TutorCardProps) {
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

  return (
    <div className="bg-white dark:bg-gray-800 rounded-xl border border-gray-200 dark:border-gray-700 p-4 sm:p-5 shadow-sm hover:shadow-md transition-all duration-200 hover:border-blue-200 dark:hover:border-blue-800">
      <div className="flex items-start gap-3">
        <div className="w-10 h-10 sm:w-12 sm:h-12 rounded-full flex items-center justify-center text-xs sm:text-sm font-bold shrink-0 bg-blue-100 text-blue-700 dark:bg-blue-900/30 dark:text-blue-400">
          {initials}
        </div>
        <div className="min-w-0 flex-1">
          <div className="flex flex-wrap items-center gap-1.5 sm:gap-2">
            <div className="truncate font-semibold text-sm sm:text-base text-gray-900 dark:text-white">
              {tutor.name || "Unnamed Tutor"}
            </div>
            <span className="shrink-0 rounded-full bg-blue-100 px-2 py-0.5 text-[8px] font-medium text-blue-700 dark:bg-blue-900/30 dark:text-blue-400">
              Tutor
            </span>
          </div>
          <div className="text-[10px] sm:text-xs text-gray-500 dark:text-gray-400 truncate">
            {tutor.email || "No email on profile"}
          </div>
        </div>
      </div>

      <button
        onClick={() => onViewProfile(tutor)}
        className="mt-3 sm:mt-4 w-full inline-flex items-center justify-center gap-1 rounded-xl border border-gray-200 dark:border-gray-700 py-1.5 sm:py-2 text-[10px] sm:text-xs font-medium text-gray-700 dark:text-gray-300 hover:bg-gray-50 dark:hover:bg-gray-700 transition-colors"
      >
        <Eye className="h-3 w-3 sm:h-3.5 sm:w-3.5" />
        <span>View Profile</span>
      </button>
    </div>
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

  if (busy) {
    return (
      <div className="flex justify-center items-center min-h-[400px]">
        <PageSkeleton variant="rows" rows={5} columns={4} />
      </div>
    );
  }

  return (
    <div className="space-y-4 sm:space-y-6 md:space-y-8 px-3 sm:px-4 md:px-6 lg:px-8 max-w-7xl mx-auto pb-20 sm:pb-0">
      {/* Header - Mobile Optimized */}
      <div className="flex flex-col xs:flex-row xs:items-center justify-between gap-3 pt-2">
        <div>
          <h1 className="text-xl sm:text-2xl md:text-3xl font-bold text-gray-900 dark:text-white">
            Tutors
          </h1>
          <p className="text-xs sm:text-sm text-gray-500 dark:text-gray-400 mt-0.5 sm:mt-1">
            {total} tutor profiles
          </p>
        </div>
        <button
          onClick={loadTutors}
          className="inline-flex items-center justify-center gap-1.5 px-3 sm:px-4 py-1.5 sm:py-2 border border-gray-300 dark:border-gray-600 rounded-xl text-xs sm:text-sm font-medium text-gray-700 dark:text-gray-300 bg-white dark:bg-gray-800 hover:bg-gray-50 dark:hover:bg-gray-700 transition-colors w-full xs:w-auto"
        >
          <RefreshCw className={`h-3.5 w-3.5 sm:h-4 sm:w-4 ${busy ? "animate-spin" : ""}`} />
          <span>Refresh</span>
        </button>
      </div>

      {error && (
        <div
          role="alert"
          className="rounded-xl border border-red-200 bg-red-50 p-4 text-sm text-red-700 dark:border-red-800 dark:bg-red-900/20 dark:text-red-400"
        >
          {error}
        </div>
      )}

      <div className="space-y-2 sm:space-y-3">
        <div className="relative">
          <Search className="absolute left-3 top-1/2 h-3.5 w-3.5 sm:h-4 sm:w-4 -translate-y-1/2 text-gray-400 dark:text-gray-500" />
          <input
            type="text"
            placeholder="Search tutors..."
            value={search}
            onChange={(e) => {
              setSearch(e.target.value);
              setPage(1);
            }}
            className="w-full rounded-xl border border-gray-300 dark:border-gray-600 bg-white dark:bg-gray-800 py-2 sm:py-2.5 pl-9 pr-3 text-xs sm:text-sm text-gray-900 dark:text-white placeholder:text-gray-400 dark:placeholder:text-gray-500 focus:ring-2 focus:ring-blue-500 focus:border-blue-500 outline-none transition-all"
          />
        </div>
      </div>

      {/* Tutors Grid - Mobile Optimized */}
      <div className="grid gap-3 sm:gap-4 grid-cols-1 xs:grid-cols-1 sm:grid-cols-2 lg:grid-cols-3">
        {tutors.length === 0 ? (
          <div className="col-span-full text-center py-8 sm:py-12">
            <Users className="h-10 w-10 sm:h-12 sm:w-12 text-gray-300 dark:text-gray-600 mx-auto mb-2 sm:mb-3" />
            <p className="text-sm text-gray-500 dark:text-gray-400">No tutors found</p>
            <p className="text-xs text-gray-400 dark:text-gray-500 mt-1">
              Try adjusting your search
            </p>
          </div>
        ) : (
          tutors.map((tutor) => (
            <TutorCard key={tutor.id} tutor={tutor} onViewProfile={handleViewProfile} />
          ))
        )}
      </div>

      {!busy && tutors.length > 0 && (
        <div className="flex items-center justify-between gap-3 rounded-xl border border-gray-200 bg-white px-4 py-3 dark:border-gray-700 dark:bg-gray-800">
          <p className="text-xs text-gray-500 dark:text-gray-400">
            Showing {Math.min((page - 1) * 50 + 1, total)}–{Math.min(page * 50, total)} of {total}{" "}
            tutors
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
      )}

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
