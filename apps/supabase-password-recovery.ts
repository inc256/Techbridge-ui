import { getSupabaseConfig } from "./supabase-config";
import { getApiBaseUrl } from "./api-base";

type RecoveryUser = {
  id: string;
  email?: string;
};

export type PasswordRecoveryContext = {
  accessToken: string;
  email: string | null;
};

function getPasswordResetRedirectUrl() {
  if (typeof window === "undefined") {
    throw new Error("Password recovery is only available in the browser.");
  }
  const configured = String(
    import.meta.env?.VITE_PASSWORD_RESET_REDIRECT_URL ?? import.meta.env?.VITE_PUBLIC_APP_URL ?? "",
  )
    .trim()
    .replace(/\/+$/, "");
  if (configured) {
    let url: URL;
    try {
      url = new URL(configured);
    } catch {
      throw new Error("VITE_PASSWORD_RESET_REDIRECT_URL must be a valid HTTP(S) URL.");
    }
    if (!["http:", "https:"].includes(url.protocol)) {
      throw new Error("VITE_PASSWORD_RESET_REDIRECT_URL must be a valid HTTP(S) URL.");
    }
    if (/\/auth\/reset-password\/?$/i.test(url.pathname)) return url.toString();
    return new URL("/auth/reset-password", url.origin).toString();
  }
  return new URL("/auth/reset-password", window.location.origin).toString();
}

async function throwAuthResponseError(response: Response) {
  const payload = await response.json().catch(() => null);
  const message =
    payload?.msg ??
    payload?.message ??
    payload?.error_description ??
    payload?.error ??
    `Supabase Auth request failed (${response.status}).`;
  if ([502, 503, 504].includes(response.status)) {
    throw new Error("Password reset is temporarily unavailable. Please try again shortly.");
  }
  throw new Error(typeof message === "string" ? message : "Supabase Auth request failed.");
}

export async function requestPasswordReset(email: string) {
  const cleanEmail = email.trim();
  if (!cleanEmail) throw new Error("Enter the email address for your account.");

  const { url, anonKey } = getSupabaseConfig();
  const redirectTo = getPasswordResetRedirectUrl();
  const apiBase = getApiBaseUrl().replace(/\/+$/, "");
  try {
    const response = await fetch(`${apiBase}/auth/password-reset/`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ email: cleanEmail, redirect_to: redirectTo }),
    });
    if (response.ok) return;
    if (![404, 502, 503, 504].includes(response.status)) await throwAuthResponseError(response);
  } catch (error) {
    if (error instanceof TypeError) {
      // The API proxy is unreachable; fall through to the direct Auth request below.
    } else {
      throw error;
    }
  }

  // Compatibility fallback for deployments that have not installed the backend route yet.
  const directResponse = await fetch(`${url}/auth/v1/recover`, {
    method: "POST",
    headers: {
      apikey: anonKey,
      "Content-Type": "application/json",
    },
    body: JSON.stringify({ email: cleanEmail, redirect_to: redirectTo }),
  });
  if (!directResponse.ok) await throwAuthResponseError(directResponse);
}

export async function inspectPasswordRecovery(hash: string, search: string) {
  const hashParams = new URLSearchParams(hash.replace(/^#/, ""));
  const searchParams = new URLSearchParams(search.replace(/^\?/, ""));
  const getParam = (key: string) => hashParams.get(key) ?? searchParams.get(key);
  const errorDescription = getParam("error_description") ?? getParam("error");

  if (typeof window !== "undefined") {
    window.history.replaceState(null, document.title, window.location.pathname);
  }
  if (errorDescription) throw new Error(errorDescription);
  if (getParam("type") !== "recovery") {
    throw new Error("This is not a valid password reset link.");
  }

  const accessToken = getParam("access_token");
  if (!accessToken) throw new Error("The password reset link is incomplete or has expired.");

  const { url, anonKey } = getSupabaseConfig();
  const response = await fetch(`${url}/auth/v1/user`, {
    headers: {
      apikey: anonKey,
      Authorization: `Bearer ${accessToken}`,
    },
  });
  if (!response.ok) await throwAuthResponseError(response);

  const user = (await response.json()) as RecoveryUser;
  if (!user || typeof user.id !== "string") {
    throw new Error("Supabase Auth did not return a valid recovery session.");
  }
  return {
    accessToken,
    email: typeof user.email === "string" ? user.email : null,
  } satisfies PasswordRecoveryContext;
}

export async function updateRecoveredPassword(accessToken: string, password: string) {
  if (!password) throw new Error("Enter a new password.");

  const { url, anonKey } = getSupabaseConfig();
  const response = await fetch(`${url}/auth/v1/user`, {
    method: "PUT",
    headers: {
      apikey: anonKey,
      Authorization: `Bearer ${accessToken}`,
      "Content-Type": "application/json",
    },
    body: JSON.stringify({ password }),
  });
  if (!response.ok) await throwAuthResponseError(response);
}
