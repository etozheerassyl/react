/**
 * Shared Asynchronous HTTP & Telemetry Client for AstraOps API Services.
 * Supports AbortSignal cancellation, configurable simulated network latency,
 * Service Worker cache source detection, and live request diagnostics.
 */

const telemetryListeners = new Set();
let telemetryEntries = [];

export function createAbortError() {
  return new DOMException('The API request was aborted by a newer operation.', 'AbortError');
}

export function isAbortError(err) {
  return Boolean(err && (err.name === 'AbortError' || err.code === 'ABORT_ERR'));
}

export function createApiError(message, { status = 500, code = 'API_ERROR' } = {}) {
  const error = new Error(message);
  error.status = status;
  error.code = code;
  return error;
}

export function recordApiTelemetry(entry) {
  const enriched = {
    id: `${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
    timestamp: new Date().toISOString(),
    ...entry,
  };
  telemetryEntries = [enriched, ...telemetryEntries].slice(0, 40);
  telemetryListeners.forEach((listener) => listener(telemetryEntries));
  return enriched;
}

export function getApiTelemetrySnapshot() {
  return telemetryEntries;
}

export function subscribeApiTelemetry(listener) {
  telemetryListeners.add(listener);
  return () => telemetryListeners.delete(listener);
}

export function delayWithSignal(ms, signal) {
  if (signal?.aborted) {
    return Promise.reject(createAbortError());
  }
  return new Promise((resolve, reject) => {
    const timer = window.setTimeout(() => {
      signal?.removeEventListener('abort', onAbort);
      resolve();
    }, ms);

    function onAbort() {
      window.clearTimeout(timer);
      reject(createAbortError());
    }

    signal?.addEventListener('abort', onAbort, { once: true });
  });
}

/**
 * Fetches a JSON endpoint relative to the application's base path, preserving
 * query parameters for HTTP inspection and Service Worker Network-First caching.
 */
export async function fetchApiJson(relativePath, { queryString = '', signal, simulatedDelayMs = 170 } = {}) {
  const startedAt = performance.now();
  const cleanPath = relativePath.replace(/^\/+/, '');
  const fullUrl = queryString ? `${cleanPath}?${queryString}` : cleanPath;

  try {
    if (simulatedDelayMs > 0) {
      await delayWithSignal(simulatedDelayMs, signal);
    }

    const response = await window.fetch(fullUrl, {
      method: 'GET',
      headers: { Accept: 'application/json' },
      signal,
    });

    const sourceHeader = response.headers.get('X-Astra-Source') || 'network';

    if (response.status === 404) {
      const err = createApiError(`Resource not found: ${cleanPath}`, {
        status: 404,
        code: 'NOT_FOUND',
      });
      recordApiTelemetry({
        method: 'GET',
        endpoint: fullUrl,
        status: 404,
        source: sourceHeader,
        durationMs: Math.round(performance.now() - startedAt),
      });
      throw err;
    }

    if (!response.ok) {
      const isOffline503 = response.status === 503 || sourceHeader === 'offline';
      const err = createApiError(
        isOffline503
          ? 'Network unavailable and this resource has not been cached for offline access yet.'
          : `API request failed with HTTP ${response.status}.`,
        {
          status: response.status,
          code: isOffline503 ? 'OFFLINE_UNCACHED' : 'HTTP_ERROR',
        }
      );
      recordApiTelemetry({
        method: 'GET',
        endpoint: fullUrl,
        status: response.status,
        source: sourceHeader,
        durationMs: Math.round(performance.now() - startedAt),
      });
      throw err;
    }

    const json = await response.json();
    recordApiTelemetry({
      method: 'GET',
      endpoint: fullUrl,
      status: 200,
      source: sourceHeader,
      durationMs: Math.round(performance.now() - startedAt),
    });

    return {
      payload: json,
      source: sourceHeader,
    };
  } catch (err) {
    if (isAbortError(err)) {
      recordApiTelemetry({
        method: 'GET',
        endpoint: fullUrl,
        status: 0,
        source: 'aborted',
        durationMs: Math.round(performance.now() - startedAt),
      });
      throw err;
    }

    if (err.code === 'NOT_FOUND' || err.code === 'OFFLINE_UNCACHED' || err.code === 'HTTP_ERROR') {
      throw err;
    }

    const offlineErr = createApiError(
      'Unable to reach AstraOps telemetry server. Check your internet connection or view cached units.',
      { status: 0, code: 'NETWORK_ERROR' }
    );
    recordApiTelemetry({
      method: 'GET',
      endpoint: fullUrl,
      status: 0,
      source: 'network-error',
      durationMs: Math.round(performance.now() - startedAt),
    });
    throw offlineErr;
  }
}
