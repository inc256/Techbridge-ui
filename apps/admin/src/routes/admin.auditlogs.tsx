import { createFileRoute } from "@tanstack/react-router";
import { useCallback, useEffect, useState } from "react";
import { Activity, RefreshCw } from "lucide-react";
import { getAdminAuditLogs, type AdminAuditLogPage } from "@/lib/api";

export const Route = createFileRoute("/admin/auditlogs")({
  component: AdminAuditLogs,
});

const pageSize = 50;
const entityTypes = [
  "users",
  "course",
  "categories",
  "module",
  "lesson",
  "quizzes",
  "question",
  "answer_options",
  "assignment",
  "assignment_upload",
  "enrollment",
  "forums",
  "discussions",
  "posts",
  "comments",
  "certificate",
  "client_error_reports",
  "lms_xp_settings",
  "lms_payment_settings",
];

function formatDate(value: string) {
  const date = new Date(value);
  return Number.isNaN(date.getTime())
    ? "Not available"
    : new Intl.DateTimeFormat(undefined, {
        dateStyle: "medium",
        timeStyle: "short",
      }).format(date);
}

function formatEntityType(value: string) {
  return value.replaceAll("_", " ");
}

function formatAuditData(value: Record<string, unknown> | null) {
  return value ? JSON.stringify(value, null, 2) : "No recorded data";
}

function AdminAuditLogs() {
  const [offset, setOffset] = useState(0);
  const [entityType, setEntityType] = useState("");
  const [data, setData] = useState<AdminAuditLogPage | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const loadLogs = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      setData(await getAdminAuditLogs(pageSize, offset, entityType || undefined));
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : "Audit logs could not be loaded.");
    } finally {
      setLoading(false);
    }
  }, [entityType, offset]);

  useEffect(() => {
    void loadLogs();
  }, [loadLogs]);

  const hasPreviousPage = offset > 0;
  const hasNextPage = Boolean(data && offset + pageSize < data.total);

  return (
    <div className="mx-auto w-full max-w-[1600px] space-y-6 px-3 pb-20 sm:px-4 md:px-6 lg:px-8">
      <header className="flex flex-wrap items-end justify-between gap-4 pt-2">
        <div>
          <h1 className="flex items-center gap-3 text-2xl font-bold text-foreground sm:text-3xl">
            <Activity className="h-7 w-7 text-primary" aria-hidden="true" />
            Audit Logs
          </h1>
          <p className="mt-1 text-sm text-muted-foreground">
            Review recorded platform changes and administrative activity.
          </p>
        </div>
        <button
          type="button"
          onClick={() => void loadLogs()}
          disabled={loading}
          className="inline-flex items-center gap-2 rounded-lg border border-border bg-card px-4 py-2 text-sm font-medium transition hover:bg-secondary disabled:opacity-60"
        >
          <RefreshCw className={`h-4 w-4 ${loading ? "animate-spin" : ""}`} aria-hidden="true" />
          Refresh
        </button>
      </header>

      <section className="overflow-hidden rounded-xl border border-border bg-card shadow-sm">
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-border p-3">
          <label className="flex items-center gap-2 text-sm text-muted-foreground">
            Entity
            <select
              value={entityType}
              onChange={(event) => {
                setOffset(0);
                setEntityType(event.target.value);
              }}
              className="rounded-lg border border-border bg-background px-3 py-2 text-sm text-foreground"
            >
              <option value="">All entities</option>
              {entityTypes.map((type) => (
                <option key={type} value={type} className="capitalize">
                  {formatEntityType(type)}
                </option>
              ))}
            </select>
          </label>
          <p className="text-xs text-muted-foreground" aria-live="polite">
            {data ? `${data.total.toLocaleString()} recorded events` : "Loading audit events…"}
          </p>
        </div>

        {error && (
          <div
            role="alert"
            className="m-4 rounded-xl border border-destructive/30 bg-destructive/5 p-4 text-sm text-destructive"
          >
            {error}
            <button
              type="button"
              onClick={() => void loadLogs()}
              className="ml-3 font-semibold underline underline-offset-2"
            >
              Try again
            </button>
          </div>
        )}

        <div className="overflow-x-auto">
          <table className="w-full min-w-[1100px] text-left text-sm">
            <thead className="bg-secondary/50 text-xs uppercase text-muted-foreground">
              <tr>
                <th className="px-4 py-3">When</th>
                <th className="px-4 py-3">Actor</th>
                <th className="px-4 py-3">Action</th>
                <th className="px-4 py-3">Entity</th>
                <th className="px-4 py-3">Change details</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-border">
              {loading ? (
                <tr>
                  <td colSpan={5} className="px-4 py-10 text-center text-muted-foreground">
                    Loading audit events…
                  </td>
                </tr>
              ) : data?.results.length ? (
                data.results.map((entry) => (
                  <tr key={entry.id} className="align-top">
                    <td className="whitespace-nowrap px-4 py-3 text-muted-foreground">
                      {formatDate(entry.created_at)}
                    </td>
                    <td className="px-4 py-3">
                      <div className="font-medium">{entry.actor_name || "Unknown actor"}</div>
                      {entry.actor_email && (
                        <div className="mt-1 text-xs text-muted-foreground">{entry.actor_email}</div>
                      )}
                    </td>
                    <td className="px-4 py-3 font-mono text-xs">{entry.action}</td>
                    <td className="px-4 py-3">
                      <div className="capitalize">{formatEntityType(entry.entity_type)}</div>
                      {entry.entity_id && (
                        <div className="mt-1 break-all font-mono text-[10px] text-muted-foreground">
                          {entry.entity_id}
                        </div>
                      )}
                    </td>
                    <td className="px-4 py-3">
                      <details>
                        <summary className="cursor-pointer text-primary">View change</summary>
                        <div className="mt-2 grid gap-3 xl:grid-cols-2">
                          <div>
                            <p className="mb-1 text-xs font-semibold text-muted-foreground">Before</p>
                            <pre className="max-h-48 overflow-auto whitespace-pre-wrap break-words rounded-lg bg-muted p-2 text-xs">
                              {formatAuditData(entry.old_data)}
                            </pre>
                          </div>
                          <div>
                            <p className="mb-1 text-xs font-semibold text-muted-foreground">After</p>
                            <pre className="max-h-48 overflow-auto whitespace-pre-wrap break-words rounded-lg bg-muted p-2 text-xs">
                              {formatAuditData(entry.new_data)}
                            </pre>
                          </div>
                        </div>
                      </details>
                    </td>
                  </tr>
                ))
              ) : (
                <tr>
                  <td colSpan={5} className="px-4 py-10 text-center text-muted-foreground">
                    No recorded audit events found.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>

        <footer className="flex flex-wrap items-center justify-between gap-3 border-t border-border px-4 py-3">
          <p className="text-xs text-muted-foreground">
            {data
              ? `Showing ${data.total === 0 ? 0 : offset + 1}–${Math.min(offset + pageSize, data.total)} of ${data.total.toLocaleString()}`
              : "Audit events are loaded from the server."}
          </p>
          <div className="flex gap-2">
            <button
              type="button"
              onClick={() => setOffset((current) => Math.max(0, current - pageSize))}
              disabled={!hasPreviousPage || loading}
              className="rounded-lg border border-border px-3 py-1.5 text-xs font-medium disabled:opacity-50"
            >
              Previous
            </button>
            <button
              type="button"
              onClick={() => setOffset((current) => current + pageSize)}
              disabled={!hasNextPage || loading}
              className="rounded-lg border border-border px-3 py-1.5 text-xs font-medium disabled:opacity-50"
            >
              Next
            </button>
          </div>
        </footer>
      </section>
    </div>
  );
}
