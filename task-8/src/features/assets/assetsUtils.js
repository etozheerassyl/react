import { CACHE_POLICY } from "../../services/settings.js";
import { logApiRetry } from "../../services/service.js";

export const STALE_TIME_MS = CACHE_POLICY.staleTimeMs;

export function parseListFilters(query = "") {
  const params = new URLSearchParams(query);
  return {
    search: params.get("search")?.trim() || "",
    status: params.get("status") || "All",
    category: params.get("category") || "All",
    priority: params.get("priority") || "All",
    watchlist: params.get("watchlist") === "true",
    sort: params.get("sort") || "name",
    page: Math.max(1, Number(params.get("page")) || 1),
    limit: Math.max(1, Number(params.get("limit")) || 6),
  };
}

export function normalizeListQuery(query = "") {
  const parsed = typeof query === "string" ? parseListFilters(query) : parseListFilters("");
  const canonical = new URLSearchParams();

  if (parsed.search) canonical.set("search", parsed.search);
  if (parsed.status && parsed.status !== "All") canonical.set("status", parsed.status);
  if (parsed.category && parsed.category !== "All") canonical.set("category", parsed.category);
  if (parsed.priority && parsed.priority !== "All") canonical.set("priority", parsed.priority);
  if (parsed.watchlist) canonical.set("watchlist", "true");
  if (parsed.sort && parsed.sort !== "name") canonical.set("sort", parsed.sort);
  if (parsed.page > 1) canonical.set("page", String(parsed.page));
  if (parsed.limit !== 6) canonical.set("limit", String(parsed.limit));

  return canonical.toString();
}

export function isNonRetriableError(error) {
  if (!error) return false;
  if (error.name === "AbortError") return true;
  if (error.isOffline) return true;
  const msg = String(error.message || "");
  return msg.includes("not found") || msg.includes("Invalid asset");
}

function waitWithSignal(ms, signal) {
  return new Promise((resolve, reject) => {
    if (signal?.aborted) {
      reject(new DOMException("Request was aborted", "AbortError"));
      return;
    }
    const timer = setTimeout(() => {
      signal?.removeEventListener("abort", onAbort);
      resolve();
    }, ms);
    function onAbort() {
      clearTimeout(timer);
      reject(new DOMException("Request was aborted", "AbortError"));
    }
    signal?.addEventListener("abort", onAbort, { once: true });
  });
}

/**
 * Executes an async API call with automatic transient-failure retry and AbortSignal awareness.
 */
export async function executeWithRetry(operationLabel, operationFn, { retries = 1, retryDelayMs = 300, signal } = {}) {
  let attempt = 0;
  while (true) {
    try {
      return await operationFn();
    } catch (err) {
      if (isNonRetriableError(err) || attempt >= retries || signal?.aborted) {
        throw err;
      }
      attempt += 1;
      logApiRetry(operationLabel, attempt, err?.message || "Transient error");
      await waitWithSignal(retryDelayMs, signal);
    }
  }
}
