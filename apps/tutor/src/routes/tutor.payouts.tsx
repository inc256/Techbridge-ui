import { createFileRoute } from "@tanstack/react-router";
import { useEffect, useState, type FormEvent } from "react";
import { TutorPageSkeleton } from "@/components/tutor-page-skeleton";
import {
  CheckCircle2,
  CreditCard,
  Info,
  Landmark,
  LoaderCircle,
  Save,
  ShieldCheck,
  Smartphone,
  WalletCards,
} from "lucide-react";
import {
  getTutorPaymentDestination,
  saveTutorPaymentDestination,
  type TutorPaymentDestination,
} from "@/lib/api";

export const Route = createFileRoute("/tutor/payouts")({
  component: TutorPayouts,
  pendingComponent: () => <TutorPageSkeleton variant="payouts" />,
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
        if (!active) return;
        setDestination(saved);
        if (saved.settlement_method) setMethod(saved.settlement_method);
      })
      .catch((cause: unknown) => {
        if (active)
          setError(cause instanceof Error ? cause.message : "Could not load payout settings.");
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

  const methodOptions: Array<{
    value: SettlementMethod;
    label: string;
    description: string;
    icon: typeof CreditCard;
  }> = [
    { value: "merchant", label: "MakyPay merchant", description: "Merchant account", icon: WalletCards },
    { value: "mobile_money", label: "Mobile money", description: "Uganda mobile wallet", icon: Smartphone },
    { value: "bank", label: "Bank account", description: "Direct bank settlement", icon: Landmark },
  ];

  const inputClass =
    "mt-2 h-11 w-full rounded-xl border border-[#dfe5e1] bg-white px-3.5 text-sm text-[#1f2937] outline-none transition placeholder:text-[#9ca3af] focus:border-[#22c55e] focus:ring-4 focus:ring-[#22c55e]/10 disabled:cursor-not-allowed disabled:bg-[#f3f4f6] disabled:opacity-70 dark:border-[#34493a] dark:bg-[#111b16] dark:text-white";

  if (loading) return <TutorPageSkeleton variant="payouts" />;

  return (
    <main className="mx-auto w-full max-w-[1180px] space-y-6 px-1 pb-24 sm:px-2 lg:pb-8">
      <header className="overflow-hidden rounded-[20px] border border-[#dfe5e1] bg-white dark:border-[#293b30] dark:bg-[#111b16]">
        <div className="flex items-start gap-4 p-5 sm:p-7">
          <div className="grid h-12 w-12 shrink-0 place-items-center rounded-2xl bg-[#e8f8ef] text-[#169b58] dark:bg-[#173524] dark:text-[#86efac]">
            <CreditCard className="h-6 w-6" aria-hidden="true" />
          </div>
          <div>
            <h1 className="text-2xl font-semibold tracking-tight text-[#17201a] dark:text-white sm:text-[28px]">
              Course payouts
            </h1>
          </div>
        </div>
        <div className="h-1 bg-gradient-to-r from-[#22c55e] via-[#86efac] to-transparent" />
      </header>

      {error && (
        <p role="alert" className="rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700 dark:border-red-900 dark:bg-red-950/30 dark:text-red-200">
          {error}
        </p>
      )}
      {message && (
        <p role="status" className="flex items-center gap-2 rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm text-emerald-700 dark:border-emerald-900 dark:bg-emerald-950/30 dark:text-emerald-300">
          <CheckCircle2 className="h-4 w-4 shrink-0" />
          {message}
        </p>
      )}

      <div className="grid items-start gap-6 lg:grid-cols-[minmax(0,1fr)_320px]">
        <section className="rounded-[20px] border border-[#dfe5e1] bg-white p-5 dark:border-[#293b30] dark:bg-[#111b16] sm:p-7">
          <form onSubmit={(event) => void saveDestination(event)}>
            <div>
              <h2 className="text-lg font-semibold text-[#17201a] dark:text-white">Payout destination</h2>
              <p className="mt-1 text-sm text-[#66736b] dark:text-[#a6b8aa]">
                Choose how you want future course sale settlements delivered.
              </p>
            </div>

            <fieldset className="mt-5" disabled={loading || saving}>
              <legend className="sr-only">Payout destination type</legend>
              <div className="grid gap-3 sm:grid-cols-3">
                {methodOptions.map((option) => {
                  const Icon = option.icon;
                  const selected = method === option.value;
                  return (
                    <button
                      type="button"
                      key={option.value}
                      aria-pressed={selected}
                      onClick={() => setMethod(option.value)}
                      className={`relative rounded-2xl border p-4 text-left transition ${
                        selected
                          ? "border-[#22c55e] bg-[#f2fbf6] shadow-[0_0_0_3px_rgba(34,197,94,0.10)] dark:border-[#22c55e] dark:bg-[#173524]"
                          : "border-[#dfe5e1] bg-white hover:border-[#a7b9ad] dark:border-[#34493a] dark:bg-[#111b16]"
                      }`}
                    >
                      {selected && <CheckCircle2 className="absolute right-3 top-3 h-4 w-4 text-[#16a34a]" />}
                      <Icon className={`h-5 w-5 ${selected ? "text-[#16a34a]" : "text-[#66736b] dark:text-[#a6b8aa]"}`} />
                      <span className="mt-3 block text-sm font-semibold text-[#17201a] dark:text-white">{option.label}</span>
                      <span className="mt-1 block text-xs text-[#66736b] dark:text-[#a6b8aa]">{option.description}</span>
                    </button>
                  );
                })}
              </div>
            </fieldset>

            <div className="my-6 h-px bg-[#edf0ed] dark:bg-[#293b30]" />

            {method === "merchant" ? (
              <label className="block text-sm font-medium text-[#344239] dark:text-[#d1d5db]">
                MakyPay merchant account number
                <input required inputMode="numeric" autoComplete="off" value={merchantAccount}
                  onChange={(event) => setMerchantAccount(event.target.value)}
                  placeholder="Enter merchant account number" disabled={loading || saving} className={inputClass} />
              </label>
            ) : method === "mobile_money" ? (
              <label className="block text-sm font-medium text-[#344239] dark:text-[#d1d5db]">
                Uganda mobile money number
                <input required type="tel" autoComplete="tel" value={phoneNumber}
                  onChange={(event) => setPhoneNumber(event.target.value)}
                  placeholder="+256 7XX XXX XXX" disabled={loading || saving} className={inputClass} />
              </label>
            ) : (
              <div className="grid gap-5 sm:grid-cols-2">
                <label className="block text-sm font-medium text-[#344239] dark:text-[#d1d5db]">
                  MakyPay bank code
                  <input required autoComplete="off" value={bankCode}
                    onChange={(event) => setBankCode(event.target.value)} disabled={loading || saving} className={inputClass} />
                </label>
                <label className="block text-sm font-medium text-[#344239] dark:text-[#d1d5db]">
                  Account holder name
                  <input required autoComplete="name" value={accountName}
                    onChange={(event) => setAccountName(event.target.value)} disabled={loading || saving} className={inputClass} />
                </label>
                <label className="block text-sm font-medium text-[#344239] dark:text-[#d1d5db] sm:col-span-2">
                  Bank account number
                  <input required autoComplete="off" value={accountNumber}
                    onChange={(event) => setAccountNumber(event.target.value)} disabled={loading || saving} className={inputClass} />
                </label>
              </div>
            )}

            <div className="mt-6 flex flex-col-reverse gap-3 sm:flex-row sm:items-center sm:justify-between">
              <p className="text-xs leading-5 text-[#66736b] dark:text-[#a6b8aa]">Your full payment details are sent securely to MakyPay.</p>
              <button type="submit" disabled={loading || saving}
                className="inline-flex min-h-11 items-center justify-center gap-2 rounded-xl bg-[#22c55e] px-5 py-2.5 text-sm font-semibold text-white transition hover:bg-[#16a34a] disabled:cursor-not-allowed disabled:opacity-60">
                {saving || loading ? <LoaderCircle className="h-4 w-4 animate-spin" aria-hidden="true" /> : <Save className="h-4 w-4" aria-hidden="true" />}
                {loading ? "Loading…" : saving ? "Saving…" : "Save destination"}
              </button>
            </div>
          </form>
        </section>

        <aside className="space-y-4">
          <section className="rounded-[20px] border border-[#dfe5e1] bg-white p-5 dark:border-[#293b30] dark:bg-[#111b16]">
            <div className="flex items-center gap-3">
              <div className={`grid h-10 w-10 place-items-center rounded-full ${destination?.configured ? "bg-[#e8f8ef] text-[#16a34a]" : "bg-[#f1f3f2] text-[#66736b] dark:bg-[#293b30]"}`}>
                {destination?.configured ? <CheckCircle2 className="h-5 w-5" /> : <Info className="h-5 w-5" />}
              </div>
              <div>
                <p className="text-sm font-semibold text-[#17201a] dark:text-white">
                  {destination?.configured ? "Destination active" : "No destination set"}
                </p>
                <p className="text-xs text-[#66736b] dark:text-[#a6b8aa]">
                  {destination?.configured ? "Ready for settlements" : "Setup is incomplete"}
                </p>
              </div>
            </div>
            {destination?.configured && (
              <div className="mt-4 rounded-xl bg-[#f7f9f7] px-3.5 py-3 text-sm dark:bg-[#17251d]">
                <p className="capitalize text-[#344239] dark:text-[#d1d5db]">{destination.settlement_method?.replace("_", " ")}</p>
                {destination.masked_last_four && <p className="mt-1 text-xs text-[#66736b] dark:text-[#a6b8aa]">Ending in •••• {destination.masked_last_four}</p>}
              </div>
            )}
          </section>
          <section className="rounded-[20px] border border-[#dfe5e1] bg-[#f8faf8] p-5 dark:border-[#293b30] dark:bg-[#17251d]">
            <div className="flex items-center gap-2 text-[#344239] dark:text-[#d1d5db]">
              <ShieldCheck className="h-5 w-5 text-[#16a34a]" />
              <h3 className="text-sm font-semibold">Secure setup</h3>
            </div>
            <p className="mt-3 text-xs leading-5 text-[#66736b] dark:text-[#a6b8aa]">
              TechBridge stores only the MakyPay destination identifier and masked account digits, not the full submitted payment details.
            </p>
          </section>
        </aside>
      </div>
    </main>
  );
}
