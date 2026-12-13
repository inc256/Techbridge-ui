export function startApiRequestTimer(app: string, method: string, path: string) {
  const startedAt = performance.now();
  const route = path
    .split("?", 1)[0]
    .replace(/[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}/gi, ":id");

  return (status: number | "network-error") => {
    if (import.meta.env.DEV) {
      const durationMs = Math.round(performance.now() - startedAt);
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
