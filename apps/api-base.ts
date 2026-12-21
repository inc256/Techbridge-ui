const FALLBACK_PRODUCTION_API_BASE = "https://backend.techbridge.namielusgroup.com/api";

export function getApiBaseUrl() {
  const configured = import.meta.env?.VITE_API_BASE_URL as string | undefined;
  const override = configured?.trim().replace(/\/+$/, "");
  if (override) return override;

  if (typeof window !== "undefined") {
    const hostname = window.location.hostname.toLowerCase();
    if (hostname === "localhost" || hostname === "127.0.0.1" || hostname === "0.0.0.0") {
      return "/api";
    }
  }

  return FALLBACK_PRODUCTION_API_BASE;
}
