import { createFileRoute } from "@tanstack/react-router";
import { PageSkeleton } from "@/components/ui/page-skeleton";
import { Layers, Edit2, Plus, X, Search, Tag, CheckCircle, Trash2, Save, Zap } from "lucide-react";
import { useEffect, useState, useCallback } from "react";
// Import the authenticated apiRequest from lib/api
import {
  apiRequest,
  getAdminXpSettings,
  updateAdminXpSettings,
  type AdminXpAction,
  type AdminXpSetting,
} from "@/lib/api";

export const Route = createFileRoute("/admin/categories")({
  component: AdminCategories,
});

// ===================== TYPES =====================

interface Category {
  id: string;
  name: string;
  slug?: string;
  description?: string;
  parent_id?: string | null;
  created_at?: string;
  updated_at?: string;
  icon?: string;
}

interface Toast {
  msg: string;
  ok: boolean;
}

const xpActions: Array<{ id: AdminXpAction; label: string; description: string }> = [
  {
    id: "lesson_completion",
    label: "Lesson completion",
    description: "Awarded when a learner completes a lesson for the first time.",
  },
  {
    id: "course_completion",
    label: "Course completion",
    description: "Awarded once when a learner completes a course.",
  },
  {
    id: "discussion_post",
    label: "Forum post or reply",
    description: "Awarded for each new forum post or reply.",
  },
  {
    id: "lesson_comment",
    label: "Lesson comment",
    description: "Awarded for each new lesson comment.",
  },
  {
    id: "assignment_review",
    label: "Assignment review",
    description: "Awarded when course staff grade an assignment submission.",
  },
  {
    id: "quiz_completion",
    label: "Quiz completion",
    description: "Awarded once when a learner passes a quiz.",
  },
];

function xpSettingsToForm(results: AdminXpSetting[]): Record<AdminXpAction, string> {
  const form: Record<AdminXpAction, string> = {
    lesson_completion: "",
    course_completion: "",
    discussion_post: "",
    lesson_comment: "",
    assignment_review: "",
    quiz_completion: "",
  };
  for (const result of results) {
    if (Object.prototype.hasOwnProperty.call(form, result.action)) {
      form[result.action] = String(result.points);
    }
  }
  if (Object.values(form).some((value) => value === "")) {
    throw new Error("The API did not return all six XP reward settings.");
  }
  return form;
}

// ===================== API FUNCTIONS =====================

async function getCategories(): Promise<Category[]> {
  const data = await apiRequest<Category[] | { results?: Category[] }>("/categories/");
  const list = Array.isArray(data) ? data : (data.results ?? []);
  return list;
}

async function createCategory(data: Partial<Category>): Promise<Category> {
  return apiRequest<Category>("/categories/", {
    method: "POST",
    body: JSON.stringify(data),
  });
}

async function updateCategory(id: string, data: Partial<Category>): Promise<Category> {
  return apiRequest<Category>(`/categories/${id}/`, {
    method: "PATCH",
    body: JSON.stringify(data),
  });
}

async function deleteCategory(id: string): Promise<void> {
  return apiRequest<void>(`/categories/${id}/`, {
    method: "DELETE",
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
  color: "blue" | "green" | "purple";
}

function StatCard({ icon: Icon, value, label, color }: StatCardProps) {
  const colors = {
    blue: "bg-blue-50 text-blue-600 dark:bg-blue-900/20 dark:text-blue-400",
    green: "bg-green-50 text-green-600 dark:bg-green-900/20 dark:text-green-400",
    purple: "bg-purple-50 text-purple-600 dark:bg-purple-900/20 dark:text-purple-400",
  };
  return (
    <div className="bg-white dark:bg-gray-800 rounded-xl border border-gray-200 dark:border-gray-700 p-3 sm:p-4 shadow-sm hover:shadow-md transition-shadow">
      <div className="flex items-center gap-2 sm:gap-3">
        <div className={`p-2 sm:p-2.5 rounded-xl ${colors[color]}`}>
          <Icon className="h-4 w-4 sm:h-5 sm:w-5" />
        </div>
        <div className="min-w-0">
          <p className="text-lg sm:text-2xl font-bold text-gray-900 dark:text-white">{value}</p>
          <p className="text-[10px] sm:text-xs text-gray-500 dark:text-gray-400">{label}</p>
        </div>
      </div>
    </div>
  );
}

// Category Card Component
interface CategoryCardProps {
  category: Category;
  subcategories: Category[];
  showMatchingSubcategories: boolean;
  onEdit: (category: Category) => void;
  onDelete: (category: Category) => void;
}

function CategoryCard({
  category,
  subcategories,
  showMatchingSubcategories,
  onEdit,
  onDelete,
}: CategoryCardProps) {
  return (
    <details
      open={showMatchingSubcategories || undefined}
      className="group rounded-xl border border-gray-200 bg-white shadow-sm transition-shadow open:shadow-md dark:border-gray-700 dark:bg-gray-800"
    >
      <summary className="flex cursor-pointer list-none items-center gap-3 p-4 sm:p-5 [&::-webkit-details-marker]:hidden">
        <div className="grid h-10 w-10 shrink-0 place-items-center rounded-xl bg-blue-50 text-blue-600 dark:bg-blue-900/20 dark:text-blue-400">
          <Layers className="h-5 w-5" aria-hidden="true" />
        </div>
        <div className="min-w-0 flex-1">
          <div className="flex flex-wrap items-center gap-2">
            <h3 className="truncate text-sm font-semibold text-gray-900 dark:text-white">
              {category.name}
            </h3>
            <span className="rounded-full bg-blue-50 px-2 py-0.5 text-[10px] font-semibold uppercase tracking-wide text-blue-700 dark:bg-blue-900/30 dark:text-blue-300">
              Main category
            </span>
          </div>
          <p className="mt-1 text-xs text-gray-500 dark:text-gray-400">
            {subcategories.length} {subcategories.length === 1 ? "subcategory" : "subcategories"}
          </p>
        </div>
        <span className="text-xs font-medium text-gray-500 group-open:rotate-180 dark:text-gray-400">
          <span aria-hidden="true">⌄</span>
        </span>
      </summary>
      <div className="border-t border-gray-100 px-4 py-3 dark:border-gray-700 sm:px-5">
        <div className="mb-3 flex justify-end gap-2">
          <button
            type="button"
            onClick={() => onEdit(category)}
            className="inline-flex items-center gap-1.5 rounded-lg border border-gray-200 px-3 py-1.5 text-xs font-medium text-gray-700 transition-colors hover:bg-gray-50 dark:border-gray-700 dark:text-gray-300 dark:hover:bg-gray-700"
          >
            <Edit2 className="h-3.5 w-3.5" aria-hidden="true" />
            Edit main category
          </button>
          <button
            type="button"
            onClick={() => onDelete(category)}
            className="inline-flex items-center gap-1.5 rounded-lg border border-gray-200 px-3 py-1.5 text-xs font-medium text-red-600 transition-colors hover:bg-red-50 dark:border-gray-700 dark:text-red-400 dark:hover:bg-red-900/20"
          >
            <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
            Delete
          </button>
        </div>
        {subcategories.length === 0 ? (
          <p className="rounded-lg bg-gray-50 px-3 py-4 text-center text-sm text-gray-500 dark:bg-gray-900/40 dark:text-gray-400">
            No subcategories yet.
          </p>
        ) : (
          <ul className="grid gap-2 sm:grid-cols-2">
            {subcategories.map((subcategory) => (
              <li
                key={subcategory.id}
                className="flex min-w-0 items-center gap-3 rounded-lg border border-gray-100 px-3 py-2.5 dark:border-gray-700"
              >
                <Tag className="h-4 w-4 shrink-0 text-gray-400" aria-hidden="true" />
                <div className="min-w-0 flex-1">
                  <p className="truncate text-sm font-medium text-gray-800 dark:text-gray-200">
                    {subcategory.name}
                  </p>
                  {subcategory.slug && (
                    <p className="truncate text-[10px] text-gray-400">{subcategory.slug}</p>
                  )}
                </div>
                <button
                  type="button"
                  onClick={() => onEdit(subcategory)}
                  aria-label={`Edit ${subcategory.name}`}
                  className="rounded-md p-1.5 text-gray-500 transition-colors hover:bg-gray-100 hover:text-blue-600 dark:hover:bg-gray-700"
                >
                  <Edit2 className="h-3.5 w-3.5" aria-hidden="true" />
                </button>
                <button
                  type="button"
                  onClick={() => onDelete(subcategory)}
                  aria-label={`Delete ${subcategory.name}`}
                  className="rounded-md p-1.5 text-gray-500 transition-colors hover:bg-red-50 hover:text-red-600 dark:hover:bg-red-900/20"
                >
                  <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                </button>
              </li>
            ))}
          </ul>
        )}
      </div>
    </details>
  );
}

// ===================== MAIN COMPONENT =====================

function AdminCategories() {
  const [categories, setCategories] = useState<Category[]>([]);
  const [busy, setBusy] = useState(true);
  const [toast, setToast] = useState<Toast | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [searchTerm, setSearchTerm] = useState("");
  const [activeTab, setActiveTab] = useState<"categories" | "xp">("categories");
  const [modal, setModal] = useState<"add" | "edit" | null>(null);
  const [editingCategory, setEditingCategory] = useState<Category | null>(null);
  const [saving, setSaving] = useState(false);
  const [form, setForm] = useState<Partial<Category>>({
    name: "",
    slug: "",
    description: "",
    parent_id: null,
  });
  const [xpForm, setXpForm] = useState<Record<AdminXpAction, string>>({
    lesson_completion: "",
    course_completion: "",
    discussion_post: "",
    lesson_comment: "",
    assignment_review: "",
    quiz_completion: "",
  });
  const [xpLoading, setXpLoading] = useState(false);
  const [xpLoaded, setXpLoaded] = useState(false);
  const [xpSaving, setXpSaving] = useState(false);
  const [xpError, setXpError] = useState<string | null>(null);

  const showToast = (msg: string, ok: boolean = true) => {
    setToast({ msg, ok });
    setTimeout(() => setToast(null), 3500);
  };

  const loadCategories = useCallback(async () => {
    setBusy(true);
    setError(null);
    try {
      const results = await getCategories();
      setCategories(results || []);
    } catch (err) {
      console.error("Failed to load categories:", err);
      setError(err instanceof Error ? err.message : "Failed to load categories");
      showToast("Failed to load categories", false);
    } finally {
      setBusy(false);
    }
  }, []);

  useEffect(() => {
    loadCategories();
  }, [loadCategories]);

  const loadXpSettings = useCallback(async () => {
    setXpLoading(true);
    setXpError(null);
    try {
      const response = await getAdminXpSettings();
      setXpForm(xpSettingsToForm(response.results));
      setXpLoaded(true);
    } catch (cause) {
      setXpError(cause instanceof Error ? cause.message : "Could not load XP reward settings.");
    } finally {
      setXpLoading(false);
    }
  }, []);

  useEffect(() => {
    void loadXpSettings();
  }, [loadXpSettings]);

  const saveXpSettings = async () => {
    if (
      Object.values(xpForm).some(
        (value) => !/^\d+$/.test(value) || Number(value) < 0 || Number(value) > 10000,
      )
    ) {
      setXpError("Enter whole-number XP values from 0 to 10,000.");
      return;
    }

    setXpSaving(true);
    setXpError(null);
    try {
      const response = await updateAdminXpSettings({
        lesson_completion: Number(xpForm.lesson_completion),
        course_completion: Number(xpForm.course_completion),
        discussion_post: Number(xpForm.discussion_post),
        lesson_comment: Number(xpForm.lesson_comment),
        assignment_review: Number(xpForm.assignment_review),
        quiz_completion: Number(xpForm.quiz_completion),
      });
      setXpForm(xpSettingsToForm(response.results));
      showToast("XP reward settings saved. Changes apply to future awards.");
    } catch (cause) {
      setXpError(cause instanceof Error ? cause.message : "Could not save XP reward settings.");
    } finally {
      setXpSaving(false);
    }
  };

  const openAddModal = () => {
    setForm({ name: "", slug: "", description: "", parent_id: null });
    setEditingCategory(null);
    setModal("add");
  };

  const openEditModal = (category: Category) => {
    setEditingCategory(category);
    setForm({
      name: category.name,
      slug: category.slug || "",
      description: category.description || "",
      parent_id: category.parent_id ?? null,
    });
    setModal("edit");
  };

  const saveCategory = async () => {
    if (!form.name?.trim()) {
      showToast("Category name is required", false);
      return;
    }

    setSaving(true);
    try {
      const slugSegment = (form.name || "")
        .trim()
        .toLowerCase()
        .replace(/[^a-z0-9]+/g, "-")
        .replace(/^-|-$/g, "");
      const parentSlug = categories.find((category) => category.id === form.parent_id)?.slug;
      const slug = form.slug?.trim() || [parentSlug, slugSegment].filter(Boolean).join("-");
      const payload = {
        name: form.name?.trim(),
        slug,
        ...(form.description?.trim() ? { description: form.description.trim() } : {}),
        parent_id: form.parent_id || null,
      };
      if (editingCategory) {
        await updateCategory(editingCategory.id, payload);
        showToast("Category updated successfully!");
      } else {
        await createCategory(payload);
        showToast("Category created successfully!");
      }
      setModal(null);
      loadCategories();
    } catch (err) {
      showToast(err instanceof Error ? err.message : "Failed to save category", false);
    } finally {
      setSaving(false);
    }
  };

  const handleDeleteCategory = async (category: Category) => {
    if (categories.some((item) => item.parent_id === category.id)) {
      showToast("Move or delete this category's subcategories before deleting it.", false);
      return;
    }
    if (!window.confirm(`Delete category "${category.name}"? This may affect courses.`)) return;
    try {
      await deleteCategory(category.id);
      showToast("Category deleted successfully!");
      loadCategories();
    } catch (err) {
      showToast(err instanceof Error ? err.message : "Failed to delete category", false);
    }
  };

  const handleChange =
    (key: keyof Category) =>
    (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement | HTMLSelectElement>) => {
      const value =
        e.target.type === "checkbox" ? (e.target as HTMLInputElement).checked : e.target.value;
      setForm((prev) => ({ ...prev, [key]: value }));
    };

  const matchesSearch = (category: Category) => {
    const term = searchTerm.trim().toLowerCase();
    return (
      !term ||
      category.name.toLowerCase().includes(term) ||
      Boolean(category.description?.toLowerCase().includes(term)) ||
      Boolean(category.slug?.toLowerCase().includes(term))
    );
  };
  const mainCategories = categories.filter((category) => !category.parent_id);
  const subcategoryCount = categories.filter((category) => Boolean(category.parent_id)).length;
  const filteredCategoryGroups = mainCategories.flatMap((category) => {
    const children = categories.filter((item) => item.parent_id === category.id);
    const parentMatches = matchesSearch(category);
    const matchingChildren = children.filter(matchesSearch);
    if (!parentMatches && matchingChildren.length === 0) return [];
    return [
      {
        category,
        subcategories: parentMatches ? children : matchingChildren,
        showMatchingSubcategories: Boolean(searchTerm.trim()),
      },
    ];
  });

  if (busy) {
    return (
      <div className="flex justify-center items-center min-h-[400px]">
        <PageSkeleton rows={5} columns={4} summaryCards={3} />
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-7xl space-y-5 px-3 pb-20 sm:px-4 sm:pb-0 md:space-y-7 md:px-6 lg:px-8">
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

      {/* Header */}
      <div className="flex flex-col justify-between gap-3 pt-2 sm:flex-row sm:items-center">
        <div>
          <h1 className="text-xl sm:text-2xl md:text-3xl font-bold text-gray-900 dark:text-white">
            Categories &amp; XP
          </h1>
          <p className="text-xs sm:text-sm text-gray-500 dark:text-gray-400 mt-0.5 sm:mt-1">
            Organize the course catalogue and manage learner reward settings.
          </p>
        </div>
        {activeTab === "categories" && (
          <button
            onClick={openAddModal}
            className="inline-flex w-full items-center justify-center gap-1.5 rounded-xl bg-blue-600 px-4 py-2 text-sm font-medium text-white shadow-sm transition-colors hover:bg-blue-700 dark:bg-blue-500 dark:hover:bg-blue-600 sm:w-auto"
          >
            <Plus className="h-4 w-4" aria-hidden="true" />
            Add category
          </button>
        )}
      </div>

      <div className="flex gap-1 rounded-xl border border-gray-200 bg-gray-100 p-1 dark:border-gray-700 dark:bg-gray-900/60">
        {[
          { id: "categories", label: "Course categories", count: categories.length },
          { id: "xp", label: "XP rewards", count: null },
        ].map((tab) => (
          <button
            key={tab.id}
            type="button"
            aria-pressed={activeTab === tab.id}
            onClick={() => setActiveTab(tab.id as "categories" | "xp")}
            className={`flex flex-1 items-center justify-center gap-2 rounded-lg px-3 py-2.5 text-sm font-semibold transition-colors ${
              activeTab === tab.id
                ? "bg-white text-gray-900 shadow-sm dark:bg-gray-800 dark:text-white"
                : "text-gray-500 hover:text-gray-800 dark:text-gray-400 dark:hover:text-gray-200"
            }`}
          >
            {tab.label}
            {tab.count !== null && (
              <span className="rounded-full bg-gray-100 px-2 py-0.5 text-[10px] font-semibold text-gray-600 dark:bg-gray-700 dark:text-gray-300">
                {mainCategories.length} + {subcategoryCount}
              </span>
            )}
          </button>
        ))}
      </div>

      {activeTab === "xp" && (
        <section className="space-y-4 rounded-xl border border-gray-200 bg-white p-4 shadow-sm dark:border-gray-700 dark:bg-gray-800 sm:p-5">
          <div className="flex items-start gap-3">
            <div className="rounded-lg bg-amber-50 p-2 text-amber-600 dark:bg-amber-900/20 dark:text-amber-400">
              <Zap className="h-5 w-5" />
            </div>
            <div>
              <h2 className="text-base font-semibold text-gray-900 dark:text-white">
                Activity XP rewards
              </h2>
              <p className="mt-1 text-xs text-gray-500 dark:text-gray-400 sm:text-sm">
                Set points for supported learning, community, and assignment review activities. Zero
                disables a reward; changes apply to future awards only. Quiz XP is set on each quiz.
              </p>
            </div>
          </div>
          {xpError && (
            <p
              role="alert"
              className="rounded-lg border border-red-200 bg-red-50 p-3 text-sm text-red-700 dark:border-red-900 dark:bg-red-950/30 dark:text-red-300"
            >
              {xpError}
            </p>
          )}
          {xpLoading && !xpLoaded ? (
            <div className="py-6 text-center text-sm text-gray-500" role="status">
              Loading XP reward settings…
            </div>
          ) : !xpLoaded ? (
            <button
              type="button"
              onClick={() => void loadXpSettings()}
              className="rounded-lg bg-blue-600 px-4 py-2 text-sm font-semibold text-white transition hover:bg-blue-700"
            >
              Try again
            </button>
          ) : (
            <form
              onSubmit={(event) => {
                event.preventDefault();
                void saveXpSettings();
              }}
              className="space-y-4"
            >
              <div className="grid gap-3 sm:grid-cols-2">
                {xpActions.map((action) => (
                  <label
                    key={action.id}
                    htmlFor={`admin-xp-${action.id}`}
                    className="rounded-xl border border-gray-200 p-4 dark:border-gray-700"
                  >
                    <span className="block text-sm font-semibold text-gray-900 dark:text-white">
                      {action.label}
                    </span>
                    <span className="mt-1 block text-xs text-gray-500 dark:text-gray-400">
                      {action.description}
                    </span>
                    <span className="mt-3 flex items-center gap-2">
                      <input
                        id={`admin-xp-${action.id}`}
                        type="number"
                        min={0}
                        max={10000}
                        step={1}
                        required
                        value={xpForm[action.id]}
                        disabled={xpSaving}
                        onChange={(event) => {
                          setXpError(null);
                          setXpForm((current) => ({
                            ...current,
                            [action.id]: event.target.value,
                          }));
                        }}
                        className="w-28 rounded-lg border border-gray-300 bg-white px-3 py-2 text-sm text-gray-900 outline-none focus:border-blue-500 focus:ring-2 focus:ring-blue-500 dark:border-gray-600 dark:bg-gray-800 dark:text-white"
                      />
                      <span className="text-sm text-gray-500 dark:text-gray-400">XP</span>
                    </span>
                  </label>
                ))}
              </div>
              <div className="flex justify-end">
                <button
                  type="submit"
                  disabled={xpSaving}
                  className="inline-flex items-center gap-2 rounded-lg bg-blue-600 px-5 py-2 text-sm font-semibold text-white transition hover:bg-blue-700 disabled:cursor-not-allowed disabled:opacity-60"
                >
                  <Save className="h-4 w-4" aria-hidden="true" />
                  {xpSaving ? "Saving…" : "Save XP rewards"}
                </button>
              </div>
            </form>
          )}
        </section>
      )}

      {activeTab === "categories" && (
        <>
          <div className="grid grid-cols-2 gap-2 sm:gap-3 md:grid-cols-3 md:gap-4">
            <StatCard
              icon={Layers}
              value={mainCategories.length}
              label="Main categories"
              color="blue"
            />
            <StatCard icon={Tag} value={subcategoryCount} label="Subcategories" color="green" />
            <StatCard
              icon={CheckCircle}
              value={categories.length}
              label="Total catalogue entries"
              color="purple"
            />
          </div>

          <div className="bg-white dark:bg-gray-800 rounded-xl border border-gray-200 dark:border-gray-700 p-3 sm:p-4 shadow-sm">
            <div className="relative">
              <Search className="absolute left-3 top-1/2 h-3.5 w-3.5 sm:h-4 sm:w-4 -translate-y-1/2 text-gray-400 dark:text-gray-500" />
              <input
                type="text"
                placeholder="Search categories by name or description..."
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                className="w-full pl-9 pr-3 py-2 text-xs sm:text-sm rounded-lg border border-gray-200 dark:border-gray-700 bg-white dark:bg-gray-800 text-gray-900 dark:text-white focus:ring-2 focus:ring-blue-500 focus:border-blue-500 outline-none transition-all"
              />
              {searchTerm && (
                <button
                  onClick={() => setSearchTerm("")}
                  className="absolute right-3 top-1/2 -translate-y-1/2 text-gray-400 hover:text-gray-600 dark:hover:text-gray-300"
                >
                  <X size={14} />
                </button>
              )}
            </div>
          </div>

          {/* Error Message */}
          {error && (
            <div className="bg-red-50 dark:bg-red-900/20 border border-red-200 dark:border-red-800 rounded-xl p-3 sm:p-4 text-sm text-red-700 dark:text-red-400">
              <strong>Error:</strong> {error}
            </div>
          )}

          <div className="space-y-3">
            {filteredCategoryGroups.length === 0 ? (
              <div className="text-center py-8 sm:py-12">
                {searchTerm ? (
                  <>
                    <Search className="h-10 w-10 sm:h-12 sm:w-12 text-gray-300 dark:text-gray-600 mx-auto mb-3" />
                    <p className="text-sm text-gray-500 dark:text-gray-400">
                      No categories match your search
                    </p>
                    <p className="text-xs text-gray-400 dark:text-gray-500 mt-1">
                      Try a different search term
                    </p>
                  </>
                ) : (
                  <>
                    <Tag className="h-10 w-10 sm:h-12 sm:w-12 text-gray-300 dark:text-gray-600 mx-auto mb-3" />
                    <p className="text-sm text-gray-500 dark:text-gray-400">No categories found</p>
                    <p className="text-xs text-gray-400 dark:text-gray-500 mt-1">
                      Use “Add category” to create a main category or a subcategory
                    </p>
                  </>
                )}
              </div>
            ) : (
              filteredCategoryGroups.map(
                ({ category, subcategories, showMatchingSubcategories }) => (
                  <CategoryCard
                    key={category.id}
                    category={category}
                    subcategories={subcategories}
                    showMatchingSubcategories={showMatchingSubcategories}
                    onEdit={openEditModal}
                    onDelete={handleDeleteCategory}
                  />
                ),
              )
            )}
          </div>
        </>
      )}

      {/* Add/Edit Modal */}
      {(modal === "add" || modal === "edit") && (
        <Modal
          title={modal === "add" ? "Add Category" : "Edit Category"}
          onClose={() => setModal(null)}
        >
          <div className="space-y-4">
            <div>
              <label className="block text-xs font-semibold text-gray-700 dark:text-gray-300 mb-1.5">
                Category Name <span className="text-red-500">*</span>
              </label>
              <input
                value={form.name || ""}
                onChange={handleChange("name")}
                placeholder="e.g. Cloud Computing"
                className="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-lg text-sm text-gray-900 dark:text-white bg-white dark:bg-gray-800 focus:ring-2 focus:ring-blue-500 focus:border-blue-500 outline-none transition-all"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-gray-700 dark:text-gray-300 mb-1.5">
                Parent category
              </label>
              <select
                value={form.parent_id || ""}
                onChange={handleChange("parent_id")}
                className="w-full rounded-lg border border-gray-300 bg-white px-3 py-2 text-sm text-gray-900 outline-none transition-all focus:border-blue-500 focus:ring-2 focus:ring-blue-500 dark:border-gray-600 dark:bg-gray-800 dark:text-white"
              >
                <option value="">None — main category</option>
                {mainCategories
                  .filter((category) => category.id !== editingCategory?.id)
                  .sort((a, b) => a.name.localeCompare(b.name))
                  .map((category) => (
                    <option key={category.id} value={category.id}>
                      {category.name}
                    </option>
                  ))}
              </select>
              <p className="mt-1 text-[11px] text-gray-500 dark:text-gray-400">
                Leave empty for a main category; choose a parent to create a subcategory.
              </p>
            </div>
            <div>
              <label className="block text-xs font-semibold text-gray-700 dark:text-gray-300 mb-1.5">
                Slug
              </label>
              <input
                value={form.slug || ""}
                onChange={handleChange("slug")}
                placeholder="auto-generated-from-name"
                className="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-lg text-sm text-gray-900 dark:text-white bg-white dark:bg-gray-800 focus:ring-2 focus:ring-blue-500 focus:border-blue-500 outline-none transition-all"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-gray-700 dark:text-gray-300 mb-1.5">
                Description
              </label>
              <textarea
                value={form.description || ""}
                onChange={handleChange("description")}
                rows={3}
                placeholder="Brief description of the category..."
                className="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-lg text-sm text-gray-900 dark:text-white bg-white dark:bg-gray-800 focus:ring-2 focus:ring-blue-500 focus:border-blue-500 outline-none transition-all resize-none"
              />
            </div>
            <div className="flex gap-3 pt-2 justify-end">
              <button
                onClick={() => setModal(null)}
                className="px-4 py-2 border border-gray-300 dark:border-gray-600 rounded-lg text-sm font-medium text-gray-700 dark:text-gray-300 hover:bg-gray-50 dark:hover:bg-gray-700 transition-colors"
              >
                Cancel
              </button>
              <button
                onClick={saveCategory}
                disabled={saving}
                className={`px-5 py-2 rounded-lg text-sm font-semibold text-white transition-all ${
                  saving
                    ? "bg-gray-400 cursor-not-allowed"
                    : "bg-blue-600 hover:bg-blue-700 dark:bg-blue-500 dark:hover:bg-blue-600 shadow-sm hover:shadow-md"
                }`}
              >
                {saving ? "Saving..." : modal === "edit" ? "Update Category" : "Add Category"}
              </button>
            </div>
          </div>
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
        .line-clamp-2 {
          display: -webkit-box;
          -webkit-line-clamp: 2;
          -webkit-box-orient: vertical;
          overflow: hidden;
        }
      `}</style>
    </div>
  );
}
