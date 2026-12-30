import { createFileRoute } from "@tanstack/react-router";
import { useEffect, useState, type FormEvent } from "react";
import { CreditCard, LoaderCircle, Save } from "lucide-react";
import { PageSkeleton } from "@/components/ui/page-skeleton";
import { getAdminPaymentSettings, updateAdminPaymentSettings } from "@/lib/api";

export const Route = createFileRoute("/admin/payments")({
  component: AdminPayments,
  pendingComponent: () => <PageSkeleton variant="commission" />,
});

function AdminPayments() {
  const [commission, setCommission] = useState("20");
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState<string | null>(null);

  useEffect(() => {
    let active = true;
    getAdminPaymentSettings()
      .then(({ settings }) => {
        if (active) setCommission(String(settings.commission_percent));
      })
      .catch((cause: unknown) => {
        if (active) {
          setError(cause instanceof Error ? cause.message : "Could not load payment settings.");
        }
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, []);

  async function saveSettings(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const value = Number(commission);
    if (!/^(100|[1-9]?\d)$/.test(commission) || !Number.isInteger(value)) {
      setError("Enter a whole-number commission from 0 to 100.");
      return;
    }

    setSaving(true);
    setError(null);
    setSuccess(null);
    try {
      const { settings } = await updateAdminPaymentSettings(value);
      setCommission(String(settings.commission_percent));
      setSuccess("Commission saved. The new rate applies to future checkouts.");
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : "Could not save payment settings.");
    } finally {
      setSaving(false);
    }
  }

  if (loading) return <PageSkeleton variant="commission" />;

  return (
    <main className="mx-auto max-w-4xl space-y-6 p-4 sm:p-6">
      <header className="flex items-start gap-4 rounded-2xl border border-border bg-card p-5 sm:p-7">
        <div className="rounded-xl bg-primary/10 p-3 text-primary">
          <CreditCard className="h-6 w-6" aria-hidden="true" />
        </div>
        <div>
          <h1 className="text-2xl font-semibold tracking-tight">Payments & commission</h1>
          <p className="mt-1 text-sm text-muted-foreground">
            Set TechBridge’s share of paid course sales. New checkouts use the saved rate; existing
            orders keep their original split.
          </p>
        </div>
      </header>

      <section className="rounded-2xl border border-border bg-card p-5 sm:p-7">
        <h2 className="text-lg font-semibold">Platform commission</h2>
        <p className="mt-1 text-sm text-muted-foreground">
          Commission is calculated from the course price before MakyPay fees. MakyPay adds its
          collection fee to the customer’s charge; the remainder is split automatically between
          TechBridge and the tutor.
        </p>

        {error && (
          <p
            role="alert"
            className="mt-5 rounded-xl border border-destructive/20 bg-destructive/5 p-3 text-sm text-destructive"
          >
            {error}
          </p>
        )}
        {success && (
          <p
            role="status"
            className="mt-5 rounded-xl border border-emerald-500/20 bg-emerald-500/5 p-3 text-sm text-emerald-700 dark:text-emerald-300"
          >
            {success}
          </p>
        )}

        <form onSubmit={(event) => void saveSettings(event)} className="mt-6 max-w-md space-y-4">
          <label htmlFor="commission-percent" className="block text-sm font-medium">
            TechBridge commission (%)
          </label>
          <div className="flex items-center gap-3">
            <input
              id="commission-percent"
              type="number"
              inputMode="numeric"
              min={0}
              max={100}
              step={1}
              required
              value={commission}
              onChange={(event) => setCommission(event.target.value)}
              disabled={loading || saving}
              className="w-36 rounded-xl border border-border bg-background px-3 py-2.5 text-sm outline-none focus:ring-2 focus:ring-primary/40 disabled:opacity-60"
              aria-describedby="commission-help"
            />
            <span className="text-sm text-muted-foreground">of each course price</span>
          </div>
          <p id="commission-help" className="text-xs text-muted-foreground">
            Allowed range: 0–100%. The default is 20%.
          </p>
          <button
            type="submit"
            disabled={loading || saving}
            className="inline-flex items-center gap-2 rounded-xl bg-primary px-4 py-2.5 text-sm font-semibold text-primary-foreground hover:bg-primary/90 disabled:cursor-not-allowed disabled:opacity-60"
          >
            {saving || loading ? (
              <LoaderCircle className="h-4 w-4 animate-spin" aria-hidden="true" />
            ) : (
              <Save className="h-4 w-4" aria-hidden="true" />
            )}
            {loading ? "Loading…" : saving ? "Saving…" : "Save commission"}
          </button>
        </form>
      </section>
    </main>
  );
}
