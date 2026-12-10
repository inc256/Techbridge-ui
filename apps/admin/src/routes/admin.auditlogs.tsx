import { createFileRoute } from "@tanstack/react-router";
import { Activity, ShieldAlert } from "lucide-react";

export const Route = createFileRoute("/admin/auditlogs")({
  component: AdminAuditLogs,
});

function AdminAuditLogs() {
  return (
    <div className="mx-auto max-w-7xl space-y-6 px-4 pb-20 sm:px-6 lg:px-8">
      <header className="pt-2">
        <h1 className="flex items-center gap-3 text-2xl font-bold text-gray-900 dark:text-white">
          <Activity className="h-7 w-7 text-blue-600 dark:text-blue-400" />
          Audit Logs
        </h1>
        <p className="mt-1 text-sm text-gray-500 dark:text-gray-400">
          Platform activity and administrative actions
        </p>
      </header>

      <section
        role="status"
        className="flex items-start gap-4 rounded-xl border border-amber-200 bg-amber-50 p-5 dark:border-amber-800 dark:bg-amber-900/20"
      >
        <ShieldAlert className="mt-0.5 h-5 w-5 shrink-0 text-amber-700 dark:text-amber-300" />
        <div>
          <h2 className="font-semibold text-amber-900 dark:text-amber-200">
            Audit logging is not connected
          </h2>
          <p className="mt-1 text-sm text-amber-800 dark:text-amber-300">
            The current LMS API does not persist audit events. This page will not show sample or fabricated activity.
          </p>
        </div>
      </section>
    </div>
  );
}
