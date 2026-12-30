import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { PageSkeleton } from "@/components/ui/page-skeleton";
import {
  Check,
  MoreHorizontal,
  Plus,
  Search,
  Edit2,
  RefreshCw,
  X,
  BookOpen,
  DollarSign,
} from "lucide-react";
import { useEffect, useState, useCallback, useRef, useMemo } from "react";
import { apiRequest as sharedApiRequest, getCategories, getCurrentUser } from "@/lib/api";
import { CourseThumb } from "@/components/course-thumb";
import { CourseReviewPanel } from "@/components/course-review-panel";

export const Route = createFileRoute("/admin/courses")({
  validateSearch: (search: Record<string, unknown>) => ({
    courseId: typeof search.courseId === "string" ? search.courseId : undefined,
  }),
  component: AdminCourses,
});

// ===================== TYPES =====================

interface Category {
  id: string;
  name: string;
  slug?: string;
  parent_id?: string | null;
}

interface Course {
  id: string;
  slug: string;
  title: string;
  instructor: string;
  ownerId: string;
  category: string;
  category_id: string;
  level: "General" | "Fundamental" | "Intermediate" | "Advanced";
  status: "draft" | "pending_approval" | "published" | "cancelled";
  price: string | number;
  currency: string | null;
  certificate: boolean;
  summary: string;
  description: string;
  thumbnail: string | null;
  created_at: string;
  updated_at: string;
}

function normalizeCourseLevel(value: unknown): Course["level"] {
  const level = String(value || "").toLowerCase();
  if (level === "general") return "General";
  if (level === "intermediate") return "Intermediate";
  if (level === "advanced") return "Advanced";
  return "Fundamental";
}

function normalizeCourseStatus(value: unknown): Course["status"] {
  const status = String(value || "").toLowerCase();
  if (status === "published") return "published";
  if (status === "pending approval" || status === "pending_approval") return "pending_approval";
  if (status === "cancelled") return "cancelled";
  return "draft";
}

function mapApiCourse(course: any, categories: Category[]): Course {
  const categoryId = course.category_id || course.category?.id || "";
  const categoryRecord = categories.find((category) => category.id === categoryId);
  const parentCategory = categoryRecord?.parent_id
    ? categories.find((category) => category.id === categoryRecord.parent_id)
    : undefined;
  const ownerCandidates = [
    course.created_by,
    course.created_by_id,
    course.owner_id,
    course.instructor_id,
    course.tutor_id,
    course.instructor?.id,
    course.tutor?.id,
  ].map((candidate) =>
    typeof candidate === "object" && candidate !== null
      ? String(candidate.id ?? candidate.user_id ?? "").trim()
      : String(candidate ?? "").trim(),
  );
  return {
    id: course.id || "",
    slug: course.slug || "",
    title: course.title || "Untitled",
    instructor: course.instructor?.full_name || course.instructor_name || "—",
    ownerId: ownerCandidates.find(Boolean) ?? "",
    category_id: categoryId,
    category:
      (parentCategory
        ? `${parentCategory.name} / ${categoryRecord?.name}`
        : categoryRecord?.name) ||
      course.category?.name ||
      course.category_name ||
      "General",
    level: normalizeCourseLevel(course.level),
    status: normalizeCourseStatus(course.status),
    currency: course.currency || null,
    certificate: Boolean(course.certificate),
    price: Number(course.price || 0),
    summary: course.summary || "",
    description: course.description || "",
    thumbnail: course.thumbnail_url || course.thumbnail || null,
    created_at: course.created_at || "",
    updated_at: course.updated_at || "",
  };
}

interface Toast {
  msg: string;
  ok: boolean;
}

interface CourseForm {
  title: string;
  slug: string;
  summary: string;
  description: string;
  level: "General" | "Fundamental" | "Intermediate" | "Advanced";
  status: "Draft" | "Published" | "Cancelled";
  price: string;
  currency: string;
  category_id: string;
  certificate: boolean;
}

// ===================== API FUNCTIONS =====================

async function apiRequest<T = any>(path: string, options: RequestInit = {}): Promise<T> {
  return sharedApiRequest<T>(path, options);
}

async function getFullCourses(): Promise<Course[]> {
  const data = await apiRequest<any>("/courses/");
  const list = Array.isArray(data) ? data : (data?.results ?? []);
  return list;
}

async function updateCourse(id: string, data: Record<string, unknown>): Promise<Course> {
  return apiRequest<Course>(`/courses/${id}/`, {
    method: "PATCH",
    body: JSON.stringify(data),
  });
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

// Stat Card Component
interface StatCardProps {
  icon: React.ElementType;
  value: string | number;
  label: string;
  color?: string;
  iconColor?: string;
  subtext?: string;
}

function StatCard({
  icon: Icon,
  value,
  label,
  color = "blue",
  iconColor = "blue",
  subtext,
}: StatCardProps) {
  return (
    <div className="bg-white dark:bg-gray-800 rounded-xl border border-gray-200 dark:border-gray-700 p-4 shadow-sm hover:shadow-md transition-shadow">
      <div className="flex items-center gap-3">
        <div className={`p-2.5 rounded-xl bg-${color}-50 dark:bg-${color}-900/20`}>
          <Icon className={`h-5 w-5 text-${iconColor}-600 dark:text-${iconColor}-400`} />
        </div>
        <div>
          <p className="text-xl sm:text-2xl font-bold text-gray-900 dark:text-white">{value}</p>
          <p className="text-xs text-gray-500 dark:text-gray-400">{label}</p>
          {subtext && <p className="text-[10px] text-gray-400 dark:text-gray-500">{subtext}</p>}
        </div>
      </div>
    </div>
  );
}

// ===================== MAIN COMPONENT =====================

function AdminCourses() {
  const { courseId: requestedCourseId } = Route.useSearch();
  const navigate = useNavigate();
  const [courses, setCourses] = useState<Course[]>([]);
  const [currentUserId, setCurrentUserId] = useState("");
  const [cats, setCats] = useState<Category[]>([]);
  const canManageCourse = (course: Course) =>
    Boolean(currentUserId && course.ownerId && course.ownerId === currentUserId);
  const [total, setTotal] = useState(0);
  const categoryGroups = useMemo(
    () =>
      cats
        .filter((category) => !category.parent_id)
        .map((parent) => ({
          parent,
          children: cats
            .filter((category) => category.parent_id === parent.id)
            .sort((a, b) => a.name.localeCompare(b.name)),
        })),
    [cats],
  );
  const standaloneCategories = categoryGroups
    .filter((group) => group.children.length === 0)
    .map((group) => group.parent);
  const [busy, setBusy] = useState(true);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [search, setSearch] = useState("");
  const [toast, setToast] = useState<Toast | null>(null);
  const [modal, setModal] = useState<"edit" | null>(null);
  const [active, setActive] = useState<Course | null>(null);
  const [reviewCourseId, setReviewCourseId] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);
  const [openDropdown, setOpenDropdown] = useState<string | null>(null);
  const dropdownRef = useRef<HTMLDivElement>(null);
  const [form, setForm] = useState<CourseForm>({
    title: "",
    slug: "",
    summary: "",
    description: "",
    level: "Fundamental",
    status: "Draft",
    price: "0",
    currency: "",
    category_id: "",
    certificate: false,
  });

  const showToast = (msg: string, ok: boolean = true) => {
    setToast({ msg, ok });
    setTimeout(() => setToast(null), 3500);
  };

  const closeReview = () => {
    setReviewCourseId(null);
    void navigate({
      to: "/admin/courses",
      search: { courseId: undefined },
      replace: true,
    });
  };

  const loadData = useCallback(() => {
    setBusy(true);
    setLoadError(null);
    Promise.all([getFullCourses(), getCategories(), getCurrentUser()])
      .then(([coursesData, categoriesData, profile]) => {
        const userId = String(profile?.id ?? "").trim();
        if (!userId) throw new Error("Could not verify your account to manage courses.");
        const enrichedCourses = (coursesData || []).map((course: any) =>
          mapApiCourse(course, categoriesData),
        );
        setCourses(enrichedCourses);
        setCurrentUserId(userId);
        setTotal(enrichedCourses.length);
        setCats(categoriesData || []);
      })
      .catch((err) => {
        console.error("Load error:", err);
        setLoadError(err instanceof Error ? err.message : "Failed to load courses");
      })
      .finally(() => setBusy(false));
  }, []);

  useEffect(() => {
    loadData();
  }, [loadData]);

  // Close dropdown when clicking outside
  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      if (dropdownRef.current && !dropdownRef.current.contains(event.target as Node)) {
        setOpenDropdown(null);
      }
    };
    document.addEventListener("mousedown", handleClickOutside);
    return () => document.removeEventListener("mousedown", handleClickOutside);
  }, []);

  const openEditModal = (course: Course) => {
    if (!canManageCourse(course)) {
      showToast("You can only edit courses you created.", false);
      return;
    }
    setActive(course);
    setForm({
      title: course.title || "",
      slug: course.slug || "",
      summary: course.summary || "",
      description: course.description || "",
      level: course.level || "Fundamental",
      status:
        course.status === "published"
          ? "Published"
          : course.status === "cancelled"
            ? "Cancelled"
            : "Draft",
      price: course.price?.toString() || "0",
      currency: course.currency || "",
      category_id: course.category_id || "",
      certificate: course.certificate,
    });
    setModal("edit");
    setOpenDropdown(null);
  };

  const saveCourse = async () => {
    if (!active || !canManageCourse(active)) {
      showToast("You can only edit courses you created.", false);
      return;
    }
    if (!form.title.trim() || !form.summary.trim() || !form.description.trim()) {
      showToast("Title, summary, and description are required", false);
      return;
    }
    if (!Number.isInteger(Number(form.price)) || Number(form.price) < 0) {
      showToast("Price must be a non-negative whole number", false);
      return;
    }
    setSaving(true);
    try {
      const payload = {
        title: form.title,
        slug:
          form.slug ||
          form.title
            .toLowerCase()
            .replace(/[^a-z0-9]+/g, "-")
            .replace(/^-|-$/g, ""),
        summary: form.summary,
        description: form.description,
        level: form.level,
        price: Math.max(0, Math.trunc(Number(form.price || "0"))),
        currency: form.currency || null,
        status: form.status,
        category_id: form.category_id || null,
        certificate: form.certificate,
      };

      await updateCourse(active.id, payload);
      showToast("Course updated successfully! ✅");
      loadData();
      setModal(null);
    } catch (ex: any) {
      console.error("Save error:", ex);
      showToast(ex.message || "Failed to save course", false);
    } finally {
      setSaving(false);
    }
  };

  const handleAction = async (action: string, course: Course) => {
    setOpenDropdown(null);
    if (!canManageCourse(course)) {
      showToast("You can only manage courses you created.", false);
      return;
    }

    switch (action) {
      case "edit":
        openEditModal(course);
        return;
      case "publish":
        try {
          await updateCourse(course.id, { status: "Published" });
          showToast(`"${course.title}" published! 🚀`);
          loadData();
        } catch (err) {
          showToast("Failed to publish course", false);
        }
        return;
      case "archive":
        try {
          await updateCourse(course.id, { status: "Cancelled" });
          showToast(`"${course.title}" cancelled`);
          loadData();
        } catch (err) {
          showToast("Failed to archive course", false);
        }
        return;
      default:
        return;
    }
  };

  const toggleDropdown = (e: React.MouseEvent, courseId: string) => {
    e.preventDefault();
    e.stopPropagation();
    setOpenDropdown(openDropdown === courseId ? null : courseId);
  };

  const handleChange =
    (key: keyof CourseForm) =>
    (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement | HTMLSelectElement>) => {
      const value =
        e.target.type === "checkbox" ? (e.target as HTMLInputElement).checked : e.target.value;
      setForm((p) => ({ ...p, [key]: value }));
    };

  const getStatusColor = (status: string) => {
    const statusMap: Record<string, { bg: string; text: string; dot: string }> = {
      published: {
        bg: "bg-green-100 dark:bg-green-900/30",
        text: "text-green-700 dark:text-green-400",
        dot: "bg-green-500",
      },
      pending_approval: {
        bg: "bg-amber-100 dark:bg-amber-900/30",
        text: "text-amber-700 dark:text-amber-300",
        dot: "bg-amber-500",
      },
      draft: {
        bg: "bg-yellow-100 dark:bg-yellow-900/30",
        text: "text-yellow-700 dark:text-yellow-400",
        dot: "bg-yellow-500",
      },
      cancelled: {
        bg: "bg-gray-100 dark:bg-gray-700",
        text: "text-gray-700 dark:text-gray-400",
        dot: "bg-gray-500",
      },
    };
    return statusMap[status] || statusMap["draft"];
  };

  const getStatusLabel = (status: string) => {
    const map: Record<string, string> = {
      published: "Published",
      pending_approval: "Pending Approval",
      draft: "Draft",
      cancelled: "Cancelled",
    };
    return map[status] || status || "Draft";
  };

  const getLevelLabel = (level: string) => {
    return level || "Fundamental";
  };

  // Calculate stats
  const totalCourses = courses.length;
  const publishedCourses = courses.filter((c) => c.status === "published").length;
  const paidCourses = courses.filter((c) => Number(c.price) > 0).length;
  const freeCourses = totalCourses - paidCourses;

  const searchedCourses = courses.filter((c) => {
    if (!search) return true;
    const term = search.toLowerCase();
    return (
      (c.title || "").toLowerCase().includes(term) ||
      (c.instructor || "").toLowerCase().includes(term) ||
      (c.category || "").toLowerCase().includes(term)
    );
  });
  const selectedReviewCourseId = reviewCourseId ?? requestedCourseId;

  if (busy) {
    return (
      <div className="flex justify-center items-center min-h-[400px]">
        <PageSkeleton rows={5} columns={6} summaryCards={4} />
      </div>
    );
  }

  return (
    <div className="space-y-4 sm:space-y-6 md:space-y-8 px-3 sm:px-4 md:px-6 lg:px-8 max-w-7xl mx-auto pb-20 sm:pb-0">
      {/* Toast Notification */}
      {toast && (
        <div
          className={`
          fixed top-4 sm:top-6 left-4 right-4 sm:left-auto sm:right-6 z-50 px-3 sm:px-4 py-2.5 sm:py-3 rounded-xl text-white text-xs sm:text-sm font-medium shadow-lg
          ${toast.ok ? "bg-green-500" : "bg-red-500"}
          animate-slide-in
        `}
        >
          <div className="flex items-center gap-2">
            <span className="flex-1">{toast.msg}</span>
            <button onClick={() => setToast(null)} className="text-white/80 hover:text-white">
              <X size={16} />
            </button>
          </div>
        </div>
      )}

      {loadError && (
        <div
          role="alert"
          className="flex flex-col gap-3 rounded-xl border border-red-200 bg-red-50 p-4 text-sm text-red-700 dark:border-red-800 dark:bg-red-900/20 dark:text-red-300 sm:flex-row sm:items-center sm:justify-between"
        >
          <span>{loadError}</span>
          <button
            type="button"
            onClick={loadData}
            disabled={busy}
            className="inline-flex items-center gap-2 self-start rounded-lg border border-red-300 px-3 py-1.5 font-medium hover:bg-red-100 disabled:opacity-60 dark:border-red-700 dark:hover:bg-red-900/40 sm:self-auto"
          >
            <RefreshCw className={`h-3.5 w-3.5 ${busy ? "animate-spin" : ""}`} />
            Retry
          </button>
        </div>
      )}

      {/* Header */}
      <div className="flex flex-col xs:flex-row xs:items-center justify-between gap-3 pt-2">
        <div>
          <h1 className="text-xl sm:text-2xl md:text-3xl font-bold text-gray-900 dark:text-white flex items-center gap-3">
            <BookOpen className="h-6 w-6 sm:h-7 sm:w-7 text-blue-600 dark:text-blue-400" />
            <span>Course Management</span>
            <span className="text-sm font-medium text-blue-600 dark:text-blue-400 bg-blue-50 dark:bg-blue-900/20 px-3 py-1 rounded-full">
              {totalCourses} courses
            </span>
          </h1>
          <p className="text-xs sm:text-sm text-gray-500 dark:text-gray-400 mt-0.5 sm:mt-1">
            Review pending tutor submissions before approving them. Other course edits remain
            limited to courses you created.
          </p>
        </div>
        <div className="flex gap-2 sm:gap-3 w-full xs:w-auto">
          <Link
            to="/admin/course-builder"
            className="inline-flex items-center justify-center gap-1.5 px-3 sm:px-4 py-1.5 sm:py-2 rounded-xl bg-blue-600 hover:bg-blue-700 dark:bg-blue-500 dark:hover:bg-blue-600 text-white text-xs sm:text-sm font-medium transition-colors shadow-sm hover:shadow-md flex-1 xs:flex-none"
          >
            <Plus className="h-3.5 w-3.5 sm:h-4 sm:w-4" />
            <span>New Course</span>
          </Link>
        </div>
      </div>

      {/* Stats Row */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 sm:gap-4">
        <StatCard
          icon={BookOpen}
          value={publishedCourses}
          label="Published Courses"
          color="blue"
          iconColor="blue"
        />
        <StatCard
          icon={DollarSign}
          value={paidCourses}
          label="Paid"
          color="purple"
          iconColor="purple"
        />
        <StatCard icon={BookOpen} value={freeCourses} label="Free" color="teal" iconColor="teal" />
        <StatCard
          icon={BookOpen}
          value={cats.length}
          label="Categories"
          color="green"
          iconColor="green"
        />
      </div>

      {/* Search and Filters */}
      <div className="bg-white dark:bg-gray-800 rounded-xl border border-gray-200 dark:border-gray-700 p-3 sm:p-4 shadow-sm">
        <div className="flex flex-col sm:flex-row gap-3 items-center">
          <div className="relative flex-1 w-full">
            <Search className="absolute left-3 top-1/2 h-3.5 w-3.5 sm:h-4 sm:w-4 -translate-y-1/2 text-gray-400 dark:text-gray-500" />
            <input
              type="text"
              placeholder="Search courses by title, instructor, or category..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              className="w-full pl-9 pr-3 py-2 text-xs sm:text-sm rounded-lg border border-gray-200 dark:border-gray-700 bg-white dark:bg-gray-800 text-gray-900 dark:text-white placeholder:text-gray-400 dark:placeholder:text-gray-500 focus:ring-2 focus:ring-blue-500 focus:border-blue-500 outline-none transition-all"
            />
            {search && (
              <button
                onClick={() => setSearch("")}
                className="absolute right-3 top-1/2 -translate-y-1/2 text-gray-400 hover:text-gray-600 dark:hover:text-gray-300"
              >
                <X size={14} />
              </button>
            )}
          </div>
        </div>
      </div>

      {/* Courses Table */}
      <div className="bg-white dark:bg-gray-800 rounded-xl border border-gray-200 dark:border-gray-700 shadow-sm overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead>
              <tr className="bg-gray-50 dark:bg-gray-700/30 border-b border-gray-200 dark:border-gray-700">
                <th className="text-left py-3 px-3 sm:py-4 sm:px-4 text-[10px] sm:text-xs font-semibold text-gray-500 dark:text-gray-400 uppercase tracking-wider">
                  <span className="flex items-center gap-1.5">
                    <BookOpen className="h-3 w-3" />
                    Course
                  </span>
                </th>
                <th className="text-left py-3 px-3 sm:py-4 sm:px-4 text-[10px] sm:text-xs font-semibold text-gray-500 dark:text-gray-400 uppercase tracking-wider hidden md:table-cell">
                  Instructor
                </th>
                <th className="text-left py-3 px-3 sm:py-4 sm:px-4 text-[10px] sm:text-xs font-semibold text-gray-500 dark:text-gray-400 uppercase tracking-wider hidden sm:table-cell">
                  Level
                </th>
                <th className="text-left py-3 px-3 sm:py-4 sm:px-4 text-[10px] sm:text-xs font-semibold text-gray-500 dark:text-gray-400 uppercase tracking-wider">
                  Status
                </th>
                <th className="text-left py-3 px-3 sm:py-4 sm:px-4 text-[10px] sm:text-xs font-semibold text-gray-500 dark:text-gray-400 uppercase tracking-wider hidden sm:table-cell">
                  Price
                </th>
                <th className="text-left py-3 px-3 sm:py-4 sm:px-4 text-[10px] sm:text-xs font-semibold text-gray-500 dark:text-gray-400 uppercase tracking-wider">
                  Actions
                </th>
              </tr>
            </thead>
            <tbody>
              {searchedCourses.length === 0 ? (
                <tr>
                  <td colSpan={6} className="py-8 sm:py-12 text-center">
                    <div className="flex flex-col items-center justify-center">
                      <BookOpen className="h-10 w-10 text-gray-300 dark:text-gray-600 mx-auto mb-3" />
                      <p className="text-sm text-gray-500 dark:text-gray-400">
                        {search ? "No courses match your search" : "No courses found"}
                      </p>
                      <p className="text-xs text-gray-400 dark:text-gray-500 mt-1">
                        {search
                          ? "Try a different search term"
                          : 'Click "New Course" to create one'}
                      </p>
                    </div>
                  </td>
                </tr>
              ) : (
                searchedCourses.map((course) => {
                  const statusColors = getStatusColor(course.status);

                  return (
                    <tr
                      key={course.id}
                      className="border-b border-gray-100 dark:border-gray-700/50 last:border-0 hover:bg-gray-50 dark:hover:bg-gray-700/50 transition-colors duration-150 group"
                    >
                      <td className="py-3 px-3 sm:py-4 sm:px-4">
                        <div className="flex items-center gap-3">
                          <div className="w-10 h-10 sm:w-12 sm:h-12 rounded-lg shrink-0 overflow-hidden">
                            <CourseThumb
                              variant="network"
                              color="#dcebe4"
                              thumbnail={course.thumbnail}
                              title={course.title}
                              className="h-full w-full rounded-lg"
                            />
                          </div>
                          <div className="min-w-0">
                            <div className="flex items-center gap-1.5">
                              <p className="text-sm font-semibold text-gray-900 dark:text-white truncate">
                                {course.title}
                              </p>
                            </div>
                            <p className="text-xs text-gray-500 dark:text-gray-400 truncate">
                              {course.category || "General"}
                            </p>
                          </div>
                        </div>
                      </td>
                      <td className="py-3 px-3 sm:py-4 sm:px-4 hidden md:table-cell">
                        <span className="text-sm text-gray-600 dark:text-gray-300">
                          {course.instructor || "—"}
                        </span>
                      </td>
                      <td className="py-3 px-3 sm:py-4 sm:px-4 hidden sm:table-cell">
                        <span className="inline-flex items-center px-2.5 py-1 rounded-full text-[10px] sm:text-xs font-medium bg-gray-100 dark:bg-gray-700 text-gray-700 dark:text-gray-300">
                          {getLevelLabel(course.level)}
                        </span>
                      </td>
                      <td className="py-3 px-3 sm:py-4 sm:px-4">
                        <span
                          className={`inline-flex items-center gap-1 rounded-full px-2.5 py-1 text-[10px] sm:text-xs font-medium ${statusColors.bg} ${statusColors.text}`}
                        >
                          <span className={`w-1.5 h-1.5 rounded-full ${statusColors.dot}`} />
                          {getStatusLabel(course.status)}
                        </span>
                      </td>
                      <td className="py-3 px-3 sm:py-4 sm:px-4 hidden sm:table-cell">
                        <span
                          className={`text-sm font-semibold ${
                            Number(course.price) <= 0
                              ? "text-green-600 dark:text-green-400"
                              : "text-gray-700 dark:text-gray-300"
                          }`}
                        >
                          {Number(course.price) <= 0
                            ? "FREE"
                            : `${course.currency || ""} ${Number(course.price || 0).toLocaleString()}`.trim()}
                        </span>
                      </td>
                      <td className="py-3 px-3 sm:py-4 sm:px-4">
                        {course.status === "pending_approval" ? (
                          <button
                            type="button"
                            onClick={() => setReviewCourseId(course.id)}
                            className="inline-flex items-center gap-1 rounded-lg bg-amber-600 px-3 py-2 text-xs font-semibold text-white transition hover:bg-amber-700"
                          >
                            <Check className="h-3.5 w-3.5" /> Review & approve
                          </button>
                        ) : canManageCourse(course) ? (
                          <div className="relative" ref={dropdownRef}>
                            <button
                              onClick={(e) => toggleDropdown(e, course.id)}
                              className="p-1.5 rounded-lg hover:bg-gray-100 dark:hover:bg-gray-700 transition-colors text-gray-400 hover:text-gray-600 dark:hover:text-gray-300"
                            >
                              <MoreHorizontal className="h-4 w-4" />
                            </button>
                            {openDropdown === course.id && (
                              <div className="absolute right-0 mt-1 w-48 bg-white dark:bg-gray-800 rounded-xl shadow-lg border border-gray-200 dark:border-gray-700 py-1 z-50 min-w-[160px]">
                                <button
                                  onClick={() => handleAction("edit", course)}
                                  className="w-full flex items-center gap-2 px-4 py-2 text-sm text-gray-700 dark:text-gray-300 hover:bg-gray-100 dark:hover:bg-gray-700 transition-colors text-left"
                                >
                                  <Edit2 className="h-4 w-4" /> Edit
                                </button>
                                {course.status !== "published" && course.status !== "cancelled" && (
                                  <button
                                    onClick={() => handleAction("publish", course)}
                                    className="w-full flex items-center gap-2 px-4 py-2 text-sm text-green-600 dark:text-green-400 hover:bg-green-50 dark:hover:bg-green-900/20 transition-colors text-left"
                                  >
                                    <Check className="h-4 w-4" /> Publish
                                  </button>
                                )}
                                {course.status !== "cancelled" && (
                                  <button
                                    onClick={() => handleAction("archive", course)}
                                    className="w-full flex items-center gap-2 px-4 py-2 text-sm text-gray-700 dark:text-gray-300 hover:bg-gray-100 dark:hover:bg-gray-700 transition-colors text-left"
                                  >
                                    <X className="h-4 w-4" /> Cancel
                                  </button>
                                )}
                              </div>
                            )}
                          </div>
                        ) : (
                          <span className="text-xs text-gray-400 dark:text-gray-500">
                            Read only
                          </span>
                        )}
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>

        {/* Footer with count */}
        {searchedCourses.length > 0 && (
          <div className="px-3 sm:px-4 py-2 sm:py-3 border-t border-gray-200 dark:border-gray-700 bg-gray-50 dark:bg-gray-700/30 flex flex-col sm:flex-row sm:items-center justify-between gap-2">
            <p className="text-[10px] sm:text-xs text-gray-500 dark:text-gray-400">
              Showing{" "}
              <span className="font-medium text-gray-700 dark:text-gray-300">
                {searchedCourses.length}
              </span>{" "}
              of{" "}
              <span className="font-medium text-gray-700 dark:text-gray-300">{courses.length}</span>{" "}
              courses
            </p>
            <div className="flex items-center gap-3 text-[10px] sm:text-xs text-gray-400 dark:text-gray-500">
              <span className="flex items-center gap-1">
                <span className="w-2 h-2 rounded-full bg-green-500" />
                Published
              </span>
              <span className="flex items-center gap-1">
                <span className="w-2 h-2 rounded-full bg-yellow-500" />
                Draft
              </span>
              <span className="flex items-center gap-1">
                <span className="w-2 h-2 rounded-full bg-orange-500" />
                Pending
              </span>
            </div>
          </div>
        )}
      </div>

      {/* Add/Edit Modal */}
      {modal === "edit" && (
        <Modal title="Edit Course" onClose={() => setModal(null)}>
          <div className="space-y-4">
            <div>
              <label className="block text-xs font-semibold text-gray-700 dark:text-gray-300 mb-1.5">
                Course Title <span className="text-red-500">*</span>
              </label>
              <input
                value={form.title}
                onChange={handleChange("title")}
                placeholder="e.g. Networking Essentials"
                className="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-lg text-sm text-gray-900 dark:text-white bg-white dark:bg-gray-800 focus:ring-2 focus:ring-blue-500 focus:border-blue-500 outline-none transition-all"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-gray-700 dark:text-gray-300 mb-1.5">
                Slug (URL)
              </label>
              <input
                value={form.slug}
                onChange={handleChange("slug")}
                placeholder="auto-generated from title"
                className="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-lg text-sm text-gray-900 dark:text-white bg-white dark:bg-gray-800 focus:ring-2 focus:ring-blue-500 focus:border-blue-500 outline-none transition-all"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-gray-700 dark:text-gray-300 mb-1.5">
                Summary <span className="text-red-500">*</span>
              </label>
              <textarea
                value={form.summary}
                onChange={handleChange("summary")}
                rows={2}
                className="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-lg text-sm text-gray-900 dark:text-white bg-white dark:bg-gray-800 focus:ring-2 focus:ring-blue-500 focus:border-blue-500 outline-none transition-all resize-none"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-gray-700 dark:text-gray-300 mb-1.5">
                Description <span className="text-red-500">*</span>
              </label>
              <textarea
                value={form.description}
                onChange={handleChange("description")}
                rows={3}
                className="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-lg text-sm text-gray-900 dark:text-white bg-white dark:bg-gray-800 focus:ring-2 focus:ring-blue-500 focus:border-blue-500 outline-none transition-all resize-none"
              />
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="block text-xs font-semibold text-gray-700 dark:text-gray-300 mb-1.5">
                  Level
                </label>
                <select
                  value={form.level}
                  onChange={handleChange("level")}
                  className="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-lg text-sm text-gray-900 dark:text-white bg-white dark:bg-gray-800 focus:ring-2 focus:ring-blue-500 focus:border-blue-500 outline-none transition-all"
                >
                  {["General", "Fundamental", "Intermediate", "Advanced"].map((l) => (
                    <option key={l} value={l}>
                      {l}
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label className="block text-xs font-semibold text-gray-700 dark:text-gray-300 mb-1.5">
                  Status
                </label>
                <select
                  value={form.status}
                  onChange={handleChange("status")}
                  className="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-lg text-sm text-gray-900 dark:text-white bg-white dark:bg-gray-800 focus:ring-2 focus:ring-blue-500 focus:border-blue-500 outline-none transition-all"
                >
                  {["Draft", "Published", "Cancelled"].map((s) => (
                    <option key={s} value={s}>
                      {s}
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label className="block text-xs font-semibold text-gray-700 dark:text-gray-300 mb-1.5">
                  Price
                </label>
                <input
                  type="number"
                  min="0"
                  step="1"
                  value={form.price}
                  onChange={handleChange("price")}
                  placeholder="0"
                  className="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-lg text-sm text-gray-900 dark:text-white bg-white dark:bg-gray-800 focus:ring-2 focus:ring-blue-500 focus:border-blue-500 outline-none transition-all"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-gray-700 dark:text-gray-300 mb-1.5">
                  Currency
                </label>
                <select
                  value={form.currency}
                  onChange={handleChange("currency")}
                  className="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-lg text-sm text-gray-900 dark:text-white bg-white dark:bg-gray-800 focus:ring-2 focus:ring-blue-500 focus:border-blue-500 outline-none transition-all"
                >
                  <option value="">— No currency —</option>
                  {["UGX", "USD", "GHS", "KES", "TZS", "RWF", "BIF", "ETB", "NGN", "ZAR"].map(
                    (currency) => (
                      <option key={currency} value={currency}>
                        {currency}
                      </option>
                    ),
                  )}
                </select>
              </div>
            </div>
            <div>
              <label className="block text-xs font-semibold text-gray-700 dark:text-gray-300 mb-1.5">
                Category
              </label>
              <select
                value={form.category_id || ""}
                onChange={handleChange("category_id")}
                className="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-lg text-sm text-gray-900 dark:text-white bg-white dark:bg-gray-800 focus:ring-2 focus:ring-blue-500 focus:border-blue-500 outline-none transition-all"
              >
                <option value="">— No category —</option>
                {categoryGroups
                  .filter((group) => group.children.length > 0)
                  .sort((a, b) => a.parent.name.localeCompare(b.parent.name))
                  .map((group) => (
                    <optgroup key={group.parent.id} label={group.parent.name}>
                      {group.children.map((subcategory) => (
                        <option key={subcategory.id} value={subcategory.id}>
                          {subcategory.name}
                        </option>
                      ))}
                    </optgroup>
                  ))}
                {standaloneCategories.length > 0 && (
                  <optgroup label="Other categories">
                    {standaloneCategories.map((category) => (
                      <option key={category.id} value={category.id}>
                        {category.name}
                      </option>
                    ))}
                  </optgroup>
                )}
              </select>
            </div>
            <label className="flex items-center gap-3 rounded-lg border border-gray-200 px-3 py-3 text-sm text-gray-700 dark:border-gray-700 dark:text-gray-200">
              <input
                type="checkbox"
                checked={form.certificate}
                onChange={handleChange("certificate")}
                className="h-4 w-4 accent-blue-600"
              />
              Automatically issue a certificate when every course lesson is complete
            </label>
            <div className="flex gap-3 pt-2 justify-end">
              <button
                onClick={() => setModal(null)}
                className="px-4 py-2 border border-gray-300 dark:border-gray-600 rounded-lg text-sm font-medium text-gray-700 dark:text-gray-300 hover:bg-gray-50 dark:hover:bg-gray-700 transition-colors"
              >
                Cancel
              </button>
              <button
                onClick={saveCourse}
                disabled={saving}
                className={`px-5 py-2 rounded-lg text-sm font-semibold text-white transition-all ${
                  saving
                    ? "bg-gray-400 cursor-not-allowed"
                    : "bg-blue-600 hover:bg-blue-700 dark:bg-blue-500 dark:hover:bg-blue-600 shadow-sm hover:shadow-md"
                }`}
              >
                {saving ? "Saving..." : "Save Changes"}
              </button>
            </div>
          </div>
        </Modal>
      )}
      {selectedReviewCourseId && (
        <Modal
          title={`Review ${courses.find((course) => course.id === selectedReviewCourseId)?.title ?? "Course"}`}
          onClose={closeReview}
        >
          <CourseReviewPanel
            courseId={selectedReviewCourseId}
            onComplete={() => {
              closeReview();
              loadData();
            }}
          />
        </Modal>
      )}

      {/* Custom CSS */}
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
        .border-3 {
          border-width: 3px;
        }
      `}</style>
    </div>
  );
}
