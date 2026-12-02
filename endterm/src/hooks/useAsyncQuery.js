import { useCallback, useEffect, useRef, useState } from 'react';
import { isAbortError } from '../services/apiClient.js';

/**
 * Custom Hook #2 — Generic Asynchronous Data-Fetching Hook (`useAsyncQuery`).
 *
 * Manages `{ data, loading, error, errorCode, source, refetch, setData }` with:
 * - Automatic `AbortController` cancellation on dependency change or unmount
 * - Monotonic request sequence guard to prevent stale/out-of-order responses
 *   from overwriting newer results
 */
export function useAsyncQuery(queryFn, deps = []) {
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [errorCode, setErrorCode] = useState(null);
  const [source, setSource] = useState('network');
  const [reloadTick, setReloadTick] = useState(0);

  const requestSeqRef = useRef(0);
  const queryFnRef = useRef(queryFn);
  queryFnRef.current = queryFn;

  useEffect(() => {
    const controller = new AbortController();
    const currentSeq = ++requestSeqRef.current;

    setLoading(true);
    setError(null);
    setErrorCode(null);

    queryFnRef
      .current({ signal: controller.signal })
      .then((result) => {
        if (controller.signal.aborted || currentSeq !== requestSeqRef.current) {
          return;
        }
        const unwrappedData =
          result && typeof result === 'object' && 'data' in result ? result.data : result;
        const resolvedSource =
          result && typeof result === 'object' && result.source ? result.source : 'network';

        setData(unwrappedData);
        setSource(resolvedSource);
        setLoading(false);
      })
      .catch((err) => {
        if (
          controller.signal.aborted ||
          isAbortError(err) ||
          currentSeq !== requestSeqRef.current
        ) {
          return;
        }
        setError(err?.message || 'Unexpected error while loading resource.');
        setErrorCode(err?.code || 'API_ERROR');
        setLoading(false);
      });

    return () => {
      controller.abort();
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [...deps, reloadTick]);

  const refetch = useCallback(() => {
    setReloadTick((n) => n + 1);
  }, []);

  return {
    data,
    setData,
    loading,
    error,
    errorCode,
    isNotFound: errorCode === 'NOT_FOUND',
    source,
    refetch,
  };
}
