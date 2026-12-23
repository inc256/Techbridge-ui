import { createFileRoute } from "@tanstack/react-router";
import { useEffect, useState, type FormEvent } from "react";
import { CreditCard, LoaderCircle, Save } from "lucide-react";
import {
  getTutorPaymentDestination,
  saveTutorPaymentDestination,
  type TutorPaymentDestination,
} from "@/lib/api";

export const Route = createFileRoute("/tutor/payouts")({
  component: TutorPayouts,
});

type SettlementMethod = "merchant" | "mobile_money" | "bank";

function TutorPayouts() {
  const [method, setMethod] = useState<SettlementMethod>("merchant");
  const [merchantAccount, setMerchantAccount] = useState("");
  const [phoneNumber, setPhoneNumber] = useState("");
  const [bankCode, setBankCode] = useState("");
  const [accountNumber, setAccountNumber] = useState("");
  const [accountName, setAccountName] = useState("");
  const [destination, setDestination] = useState<TutorPaymentDestination | null>(null);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [message, setMessage] = useState<string | null>(null);

  useEffect(() => {
    let active = true;
    getTutorPaymentDestination()
      .then(({ destination: saved }) => {
        if (active) {
          setDestination(saved);
          if (saved.settlement_method) setMethod(saved.settlement_method);
        }
      })
      .catch((cause: unknown) => {
        if (active) {
          setError(cause instanceof Error ? cause.message : "Could not load payout settings.");
        }
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, []);

  async function saveDestination(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setSaving(true);
    setError(null);
    setMessage(null);
    try {
      const payload =
        method === "merchant"
          ? await saveTutorPaymentDestination({
              settlement_method: method,
              merchant_account_no: merchantAccount.trim(),
            })
          : method === "mobile_money"
            ? await saveTutorPaymentDestination({
                settlement_method: method,
                phone_number: phoneNumber.trim(),
              })
            : await saveTutorPaymentDestination({
                settlement_method: method,
                bank_code: bankCode.trim(),
                account_number: accountNumber.trim(),
                account_name: accountName.trim(),
              });
      setDestination(payload.destination);
      setMessage(
        payload.cleanup_pending
          ? "Payout destination saved. The previous MakyPay destination still needs cleanup."
          : "Payout destination saved. Future course sales will use it.",
      );
      setMerchantAccount("");
      setPhoneNumber("");
      setBankCode("");
      setAccountNumber("");
      setAccountName("");
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : "Could not save your payout destination.");
    } finally {
      setSaving(false);
    }
  }

  return (
    <main className="mx-auto max-w-3xl space-y-6 p-4 sm:p-6">
      <header className="flex items-start gap-4 rounded-2xl border border-border bg-card p-5 sm:p-7">
        <div className="rounded-xl bg-primary/10 p-3 text-primary">
          <CreditCard className="h-6 w-6" aria-hidden="true" />
        </div>
        <div>
          <h1 className="text-2xl font-semibold tracking-tight">Course payouts</h1>
          <p className="mt-1 text-sm text-muted-foreground">
            Set where your share of paid course sales should settle through MakyPay.
          </p>
        </div>
      </header>

      <section className="rounded-2xl border border-border bg-card p-5 sm:p-7">
        {destination?.configured && (
          <p className="mb-5 rounded-xl border border-emerald-500/20 bg-emerald-500/5 p-3 text-sm text-emerald-700 dark:text-emerald-300">
            Current destination: {destination.settlement_method?.replace("_", " ")}
            {destination.masked_last_four ? ` ending in ${destination.masked_last_four}` : ""}.
          </p>
        )}
        {error && (
          <p
            role="alert"
            className="mb-5 rounded-xl border border-destructive/20 bg-destructive/5 p-3 text-sm text-destructive"
          >
            {error}
          </p>
        )}
        {message && (
          <p
            role="status"
            className="mb-5 rounded-xl border border-emerald-500/20 bg-emerald-500/5 p-3 text-sm text-emerald-700 dark:text-emerald-300"
          >
            {message}
          </p>
        )}

        <form onSubmit={(event) => void saveDestination(event)} className="space-y-5">
          <label className="block space-y-2 text-sm font-medium">
            Payout destination
            <select
              value={method}
              onChange={(event) => setMethod(event.target.value as SettlementMethod)}
              disabled={loading || saving}
              className="w-full rounded-xl border border-border bg-background px-3 py-2.5 font-normal outline-none focus:ring-2 focus:ring-primary/40 disabled:opacity-60"
            >
              <option value="merchant">MakyPay merchant account</option>
              <option value="mobile_money">Uganda mobile money</option>
              <option value="bank">Bank account</option>
            </select>
          </label>

          {method === "merchant" ? (
            <label className="block space-y-2 text-sm font-medium">
              MakyPay merchant account number
              <input
                required
                inputMode="numeric"
                autoComplete="off"
                value={merchantAccount}
                onChange={(event) => setMerchantAccount(event.target.value)}
                placeholder="Merchant account number"
                disabled={loading || saving}
                className="w-full rounded-xl border border-border bg-background px-3 py-2.5 font-normal outline-none focus:ring-2 focus:ring-primary/40 disabled:opacity-60"
              />
            </label>
          ) : method === "mobile_money" ? (
            <label className="block space-y-2 text-sm font-medium">
              Uganda mobile money number
              <input
                required
                type="tel"
                autoComplete="tel"
                value={phoneNumber}
                onChange={(event) => setPhoneNumber(event.target.value)}
                placeholder="+256 7XX XXX XXX"
                disabled={loading || saving}
                className="w-full rounded-xl border border-border bg-background px-3 py-2.5 font-normal outline-none focus:ring-2 focus:ring-primary/40 disabled:opacity-60"
              />
            </label>
          ) : (
            <>
              <label className="block space-y-2 text-sm font-medium">
                MakyPay bank code
                <input
                  required
                  autoComplete="off"
                  value={bankCode}
                  onChange={(event) => setBankCode(event.target.value)}
                  disabled={loading || saving}
                  className="w-full rounded-xl border border-border bg-background px-3 py-2.5 font-normal outline-none focus:ring-2 focus:ring-primary/40 disabled:opacity-60"
                />
              </label>
              <label className="block space-y-2 text-sm font-medium">
                Account holder name
                <input
                  required
                  autoComplete="name"
                  value={accountName}
                  onChange={(event) => setAccountName(event.target.value)}
                  disabled={loading || saving}
                  className="w-full rounded-xl border border-border bg-background px-3 py-2.5 font-normal outline-none focus:ring-2 focus:ring-primary/40 disabled:opacity-60"
                />
              </label>
              <label className="block space-y-2 text-sm font-medium">
                Bank account number
                <input
                  required
                  autoComplete="off"
                  value={accountNumber}
                  onChange={(event) => setAccountNumber(event.target.value)}
                  disabled={loading || saving}
                  className="w-full rounded-xl border border-border bg-background px-3 py-2.5 font-normal outline-none focus:ring-2 focus:ring-primary/40 disabled:opacity-60"
                />
              </label>
            </>
          )}

          <p className="text-xs text-muted-foreground">
            Phone and bank details are sent to MakyPay for sub-account setup; TechBridge stores only
            the MakyPay destination ID and a masked last four digits.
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
            {loading ? "Loading…" : saving ? "Saving…" : "Save payout destination"}
          </button>
        </form>
      </section>
    </main>
  );
}
