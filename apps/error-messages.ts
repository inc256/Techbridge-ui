const technicalErrorPattern =
  /\b(?:database|sql|postgres(?:ql)?|postgrest|supabase|http|api|endpoint|schema|constraint|relation|column|table|query|stack trace|traceback|exception|internal server|response body|request failed|failed to fetch|network error|authentication service|jwt|storage bucket)\b|\b(?:PGRST\d+|SQLSTATE|[1-5]\d{2})\b/i;

function getFallbackErrorMessage(status: number, fallback?: string): string {
  if (fallback) return fallback;
  if (status === 401) return "Your session has expired. Please sign in again.";
  if (status === 403) return "You don't have permission to perform this action.";
  if (status === 404) return "We couldn't find what you requested. Refresh the page and try again.";
  if (status === 408) return "This is taking longer than expected. Please try again.";
  if (status === 413) return "This file is too large. Choose a smaller file and try again.";
  if (status === 429) return "Too many requests. Please wait a moment and try again.";
  if (status >= 500) {
    return "We're having trouble completing your request right now. Please try again shortly.";
  }
  if (status >= 400) {
    return "We couldn't complete that action. Please check the information and try again.";
  }
  return "We couldn't complete your request. Please try again.";
}

export function getUserFacingErrorMessage(
  detail: unknown,
  status: number,
  fallback?: string,
): string {
  const message =
    typeof detail === "string"
      ? detail.trim()
      : detail instanceof Error
        ? detail.message.trim()
        : detail &&
            typeof detail === "object" &&
            "message" in detail &&
            typeof detail.message === "string"
          ? detail.message.trim()
          : "";
  const containsTechnicalDetails =
    message.length > 240 ||
    /[\r\n]/.test(message) ||
    /^\s*(?:\{|\[|<)/.test(message) ||
    technicalErrorPattern.test(message);

  if (/failed to fetch|network error|connection refused/i.test(message)) {
    return getUserFacingConnectionErrorMessage();
  }

  if (!message || status >= 500 || containsTechnicalDetails) {
    return getFallbackErrorMessage(status, fallback);
  }

  return message;
}

export function getUserFacingConnectionErrorMessage(): string {
  return "We couldn't connect to the service. Check your internet connection and try again.";
}
