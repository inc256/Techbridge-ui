export function getSupabaseConfig() {
  const url = String(import.meta.env?.VITE_SUPABASE_URL ?? "")
    .trim()
    .replace(/\/+$/, "");
  const anonKey = String(import.meta.env?.VITE_SUPABASE_ANON_KEY ?? "").trim();
  if (!url || !anonKey) {
    throw new Error("Set VITE_SUPABASE_URL and VITE_SUPABASE_ANON_KEY for this frontend app.");
  }

  return { url, anonKey };
}
