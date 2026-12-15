import { createFileRoute } from "@tanstack/react-router";
import { Skeleton } from "@/components/ui/skeleton";
import {
  Search,
  RefreshCw,
  X,
  Edit2,
  Users,
  Calendar,
  ChevronLeft,
  ChevronRight,
} from "lucide-react";
import { useEffect, useState, useCallback } from "react";
import { getAdminUsers } from "@/lib/api";

export const Route = createFileRoute("/admin/students")({
  component: AdminStudents,
});

// ===================== TYPES =====================

interface Student {
  id: string;
  full_name: string;
  username: string;
  name?: string;
  email: string;
  role: string;
  first_name?: string;
  last_name?: string;
  created_at?: string;
  avatar?: string;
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
      className="fixed inset-0 bg-black/50 backdrop-blur-sm z-50 flex items-center justify-center p-4"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div className="bg-white dark:bg-gray-800 rounded-2xl w-full max-w-md shadow-2xl transform transition-all duration-300 scale-100">
        <div className="flex items-center justify-between p-5 border-b border-gray-200 dark:border-gray-700">
          <h2 className="text-lg font-semibold text-gray-900 dark:text-white">{title}</h2>
          <button
            onClick={onClose}
            className="p-1 rounded-lg hover:bg-gray-100 dark:hover:bg-gray-700 transition-colors text-gray-400 hover:text-gray-600 dark:hover:text-gray-300"
          >
            <X size={20} />
          </button>
        </div>
        <div className="p-6">{children}</div>
      </div>
    </div>
  );
}

// Student Row Component
interface StudentRowProps {
  student: Student;
  onEdit: (student: Student) => void;
}

function StudentRow({ student, onEdit }: StudentRowProps) {
  const getRoleColor = (role: string) => {
    const roleLower = role?.toLowerCase() || "student";
    if (roleLower === "admin")
      return {
        bg: "bg-purple-100 dark:bg-purple-900/30",
        text: "text-purple-700 dark:text-purple-400",
      };
    if (roleLower === "instructor" || roleLower === "tutor")
      return { bg: "bg-blue-100 dark:bg-blue-900/30", text: "text-blue-700 dark:text-blue-400" };
    return { bg: "bg-green-100 dark:bg-green-900/30", text: "text-green-700 dark:text-green-400" };
  };

  const getInitials = (name: string) => {
    if (!name) return "?";
    return name
      .split(" ")
      .map((n) => n[0])
      .join("")
      .toUpperCase()
      .slice(0, 2);
  };

  const colors = getRoleColor(student.role);
  const initials = getInitials(student.full_name || student.username || student.name || "?");
  const displayName = student.full_name || student.name || student.username || "Unknown";
  const joinedDate = student.created_at
    ? new Date(student.created_at).toLocaleDateString("en-US", {
        month: "short",
        day: "numeric",
        year: "numeric",
      })
    : "—";

  return (
    <tr className="hover:bg-gray-50 dark:hover:bg-gray-700/50 transition-colors duration-150 border-b border-gray-100 dark:border-gray-700/50">
      <td className="py-3 px-3 sm:py-4 sm:px-4">
        <div className="flex items-center gap-3">
          <div
            className={`
            w-9 h-9 sm:w-10 sm:h-10 rounded-full flex items-center justify-center text-xs sm:text-sm font-bold shrink-0
            ${colors.bg} ${colors.text}
          `}
          >
            {initials}
          </div>
          <div className="min-w-0">
            <p className="text-sm font-medium text-gray-900 dark:text-white truncate">
              {displayName}
            </p>
            <p className="text-xs text-gray-500 dark:text-gray-400 truncate sm:hidden">
              {student.email || "—"}
            </p>
          </div>
        </div>
      </td>
      <td className="py-3 px-3 sm:py-4 sm:px-4 hidden sm:table-cell">
        <p className="text-sm text-gray-600 dark:text-gray-300 truncate max-w-[150px]">
          {student.email || "—"}
        </p>
      </td>
      <td className="py-3 px-3 sm:py-4 sm:px-4 hidden md:table-cell">
        <span
          className={`
          inline-flex items-center px-2.5 py-1 rounded-full text-xs font-medium
          ${colors.bg} ${colors.text}
        `}
        >
          <span
            className={`
            w-1.5 h-1.5 rounded-full mr-1.5
            ${
              student.role === "admin"
                ? "bg-purple-500"
                : student.role === "instructor"
                  ? "bg-blue-500"
                  : "bg-green-500"
            }
          `}
          />
          {student.role || "student"}
        </span>
      </td>
      <td className="py-3 px-3 sm:py-4 sm:px-4 hidden xl:table-cell">
        <div className="flex items-center gap-1.5 text-sm text-gray-500 dark:text-gray-400">
          <Calendar className="h-3.5 w-3.5" />
          {joinedDate}
        </div>
      </td>
      <td className="py-3 px-3 sm:py-4 sm:px-4">
        <div className="flex items-center gap-1">
          <button
            onClick={() => onEdit(student)}
            className="p-1.5 rounded-lg hover:bg-gray-100 dark:hover:bg-gray-700 transition-colors text-gray-400 hover:text-blue-600 dark:hover:text-blue-400"
            title="View Details"
          >
            <Edit2 size={16} />
          </button>
        </div>
      </td>
    </tr>
  );
}

// ===================== MAIN COMPONENT =====================

function AdminStudents() {
  const [users, setUsers] = useState<Student[]>([]);
  const [total, setTotal] = useState(0);
  const [busy, setBusy] = useState(true);
  const [q, setQ] = useState("");
  const [page, setPage] = useState(1);
  const [error, setError] = useState<string | null>(null);
  const [modal, setModal] = useState<"edit" | null>(null);
  const [editing, setEditing] = useState<Student | null>(null);

  const load = useCallback(async () => {
    setBusy(true);
    setError(null);
    try {
      const response = await getAdminUsers({
        role: "student",
        search: q.trim() || undefined,
        limit: 50,
        offset: (page - 1) * 50,
      });
      setUsers(
        response.results.map((user) => {
          const name = [user.first_name, user.second_name].filter(Boolean).join(" ");
          return {
            ...user,
            full_name: name,
            email: user.email || "",
            username: user.email || "",
            avatar: user.avatar || undefined,
            last_name: user.second_name,
            role: user.role.toLowerCase(),
          };
        }),
      );
      setTotal(response.total);
    } catch (err) {
      console.error("Load error:", err);
      setError(err instanceof Error ? err.message : "Failed to load students");
    } finally {
      setBusy(false);
    }
  }, [page, q]);

  useEffect(() => {
    const t = setTimeout(load, 400);
    return () => clearTimeout(t);
  }, [load]);

  const openEdit = (u: Student) => {
    setEditing(u);
    setModal("edit");
  };

  return (
    <div className="space-y-6 md:space-y-8 px-4 sm:px-6 lg:px-8 max-w-7xl mx-auto">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pt-2">
        <div>
          <h1 className="text-2xl sm:text-3xl font-bold text-gray-900 dark:text-white">Students</h1>
          <p className="text-sm text-gray-500 dark:text-gray-400 mt-1">
            {total} students registered on the platform
          </p>
        </div>
        <div className="flex gap-2 sm:gap-3">
          <button
            onClick={load}
            className="inline-flex items-center gap-2 px-3 sm:px-4 py-2 border border-gray-300 dark:border-gray-600 rounded-xl text-sm font-medium text-gray-700 dark:text-gray-300 bg-white dark:bg-gray-800 hover:bg-gray-50 dark:hover:bg-gray-700 transition-colors"
          >
            <RefreshCw size={16} className={busy ? "animate-spin" : ""} />
            <span className="hidden sm:inline">Refresh</span>
          </button>
          <span className="inline-flex items-center px-3 py-2 rounded-xl bg-gray-100 dark:bg-gray-700 text-sm text-gray-600 dark:text-gray-300">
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
      <div className="bg-white dark:bg-gray-800 rounded-xl border border-gray-200 dark:border-gray-700 p-4 shadow-sm">
        <div className="relative max-w-md">
          <Search
            size={16}
            className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400 dark:text-gray-500"
          />
          <input
            value={q}
            onChange={(e) => {
              setQ(e.target.value);
              setPage(1);
            }}
            placeholder="Search by name or email…"
            className="w-full pl-10 pr-4 py-2.5 border border-gray-300 dark:border-gray-600 rounded-xl text-sm text-gray-900 dark:text-white bg-white dark:bg-gray-800 focus:ring-2 focus:ring-blue-500 focus:border-blue-500 outline-none transition-all"
          />
        </div>
      </div>

      {/* Table */}
      <div className="bg-white dark:bg-gray-800 rounded-xl border border-gray-200 dark:border-gray-700 shadow-sm overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead>
              <tr className="bg-gray-50 dark:bg-gray-700/50 border-b border-gray-200 dark:border-gray-700">
                <th className="text-left py-3 px-3 sm:py-4 sm:px-4 text-xs font-semibold text-gray-500 dark:text-gray-400 uppercase tracking-wider">
                  Student
                </th>
                <th className="text-left py-3 px-3 sm:py-4 sm:px-4 text-xs font-semibold text-gray-500 dark:text-gray-400 uppercase tracking-wider hidden sm:table-cell">
                  Email
                </th>
                <th className="text-left py-3 px-3 sm:py-4 sm:px-4 text-xs font-semibold text-gray-500 dark:text-gray-400 uppercase tracking-wider hidden md:table-cell">
                  Role
                </th>
                <th className="text-left py-3 px-3 sm:py-4 sm:px-4 text-xs font-semibold text-gray-500 dark:text-gray-400 uppercase tracking-wider hidden xl:table-cell">
                  Joined
                </th>
                <th className="text-left py-3 px-3 sm:py-4 sm:px-4 text-xs font-semibold text-gray-500 dark:text-gray-400 uppercase tracking-wider">
                  Actions
                </th>
              </tr>
            </thead>
            <tbody>
              {busy ? (
                <tr role="status" aria-busy="true">
                  <td colSpan={5} className="p-0">
                    <span className="sr-only">Loading students...</span>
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
              ) : users.length === 0 ? (
                <tr>
                  <td colSpan={5} className="py-12 text-center">
                    <Users className="h-12 w-12 text-gray-300 dark:text-gray-600 mx-auto mb-3" />
                    <p className="text-sm text-gray-500 dark:text-gray-400">No students found</p>
                    <p className="text-xs text-gray-400 dark:text-gray-500 mt-1">
                      Try adjusting your search
                    </p>
                  </td>
                </tr>
              ) : (
                users.map((u) => <StudentRow key={u.id} student={u} onEdit={openEdit} />)
              )}
            </tbody>
          </table>
        </div>

        {/* Footer with count */}
        {!busy && users.length > 0 && (
          <div className="px-4 py-3 border-t border-gray-200 dark:border-gray-700 bg-gray-50 dark:bg-gray-700/30">
            <div className="flex items-center justify-between gap-3">
              <p className="text-xs text-gray-500 dark:text-gray-400">
                Showing {Math.min((page - 1) * 50 + 1, total)}–{Math.min(page * 50, total)} of{" "}
                {total} students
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

      {/* Edit Modal */}
      {modal === "edit" && editing && (
        <Modal title="Student Details" onClose={() => setModal(null)}>
          <div className="space-y-3">
            <div className="flex items-center gap-4 pb-4 border-b border-gray-200 dark:border-gray-700">
              <div className="w-14 h-14 rounded-full bg-blue-100 dark:bg-blue-900/30 flex items-center justify-center text-xl font-bold text-blue-700 dark:text-blue-400">
                {(editing.full_name?.[0] || editing.username?.[0] || "?").toUpperCase()}
              </div>
              <div>
                <p className="text-base font-semibold text-gray-900 dark:text-white">
                  {editing.full_name || editing.username || "Unknown"}
                </p>
                <p className="text-sm text-gray-500 dark:text-gray-400">{editing.email}</p>
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div className="bg-gray-50 dark:bg-gray-700/50 rounded-lg p-3">
                <p className="text-xs text-gray-500 dark:text-gray-400">Role</p>
                <p className="text-sm font-medium text-gray-900 dark:text-white capitalize">
                  {editing.role || "student"}
                </p>
              </div>
            </div>

            <div className="bg-gray-50 dark:bg-gray-700/50 rounded-lg p-3">
              <p className="text-xs text-gray-500 dark:text-gray-400">Joined</p>
              <p className="text-sm font-medium text-gray-900 dark:text-white">
                {editing.created_at
                  ? new Date(editing.created_at).toLocaleDateString("en-US", {
                      weekday: "long",
                      year: "numeric",
                      month: "long",
                      day: "numeric",
                    })
                  : "—"}
              </p>
            </div>

            <div className="flex justify-end pt-2">
              <button
                onClick={() => setModal(null)}
                className="px-5 py-2 border border-gray-300 dark:border-gray-600 rounded-lg text-sm font-medium text-gray-700 dark:text-gray-300 hover:bg-gray-50 dark:hover:bg-gray-700 transition-colors"
              >
                Close
              </button>
            </div>
          </div>
        </Modal>
      )}

      {/* Custom CSS for animations */}
      <style>{`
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
      `}</style>
    </div>
  );
}
