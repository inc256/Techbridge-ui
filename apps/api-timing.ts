export function startApiRequestTimer(app: string, method: string, path: string) {
  const startedAt = performance.now();
  const route = path
    .split("?", 1)[0]
    .replace(/[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}/gi, ":id");

  return (status: number | "network-error") => {
    const durationMs = Math.round(performance.now() - startedAt);
    if (
      import.meta.env.DEV ||
      durationMs >= 1500 ||
      status === "network-error" ||
      (typeof status === "number" && status >= 500)
    ) {
      const entry = {
        timestamp: new Date().toISOString(),
        app,
        method,
        route,
        status,
        duration_ms: durationMs,
      };
      try {
        const key = "techbridge_api_audit";
        const existing = JSON.parse(sessionStorage.getItem(key) ?? "[]");
        const events = Array.isArray(existing) ? existing : [];
        sessionStorage.setItem(key, JSON.stringify([...events.slice(-99), entry]));
      } catch {
        // Diagnostics must not affect the request.
      }
      if (
        durationMs >= 1500 ||
        status === "network-error" ||
        (typeof status === "number" && status >= 500)
      ) {
        console.warn("[TechBridge API audit]", entry);
      }
      console.info(`[API TTFB] ${app} ${method} ${route} ${status} ${durationMs}ms`);
    }
  };
}

export function logDashboardTiming(app: string, page: string, startedAt: number) {
  if (import.meta.env.DEV) {
    const durationMs = Math.round(performance.now() - startedAt);
    console.info(`[Dashboard timing] ${app} ${page} ${durationMs}ms`);
  }
}
