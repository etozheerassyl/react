import { useEffect, useMemo, useRef, useCallback } from "react";
import { useDispatch, useSelector } from "react-redux";
import {
  fetchAssetsList,
  fetchAssetById,
  fetchFleetCatalog,
  createAsset,
  updateAsset,
  cycleAssetStatus,
  deleteAsset,
  setActiveListQuery,
} from "../features/assets/assetsSlice.js";
import {
  makeSelectAssetsListByQuery,
  makeSelectAssetDetail,
  selectCatalogMeta,
  selectAssetsMutationState,
  selectAssetsCacheVersion,
} from "../features/assets/assetsSelectors.js";
import { selectGlobalFleetMetrics } from "../features/dashboard/dashboardSelectors.js";
import { normalizeListQuery, STALE_TIME_MS } from "../features/assets/assetsUtils.js";

/**
 * Custom hook wrapping Redux list fetching, normalized selector lookup,
 * AbortSignal cancellation of superseded queries, and window-focus revalidation.
 */
export function useItemsList(queryString = "") {
  const dispatch = useDispatch();
  const canonicalKey = useMemo(
    () => normalizeListQuery(queryString),
    [queryString]
  );
  const selectList = useMemo(() => makeSelectAssetsListByQuery(), []);

  const listState = useSelector((state) => selectList(state, canonicalKey));
  const cacheVersion = useSelector(selectAssetsCacheVersion);

  const inFlightRef = useRef({ key: null, promise: null });
  const mountedRef = useRef(true);

  useEffect(() => {
    mountedRef.current = true;
    dispatch(setActiveListQuery(canonicalKey));

    // Abort superseded query if filters/search/page changed before previous request finished
    if (
      inFlightRef.current.promise &&
      inFlightRef.current.key !== null &&
      inFlightRef.current.key !== canonicalKey
    ) {
      inFlightRef.current.promise.abort();
    }

    const promise = dispatch(fetchAssetsList({ query: canonicalKey }));
    inFlightRef.current = { key: canonicalKey, promise };

    return () => {
      mountedRef.current = false;
      setTimeout(() => {
        if (
          !mountedRef.current &&
          inFlightRef.current.promise === promise
        ) {
          promise.abort();
        }
      }, 0);
    };
  }, [dispatch, canonicalKey, cacheVersion]);

  // Stale-while-revalidate on window focus
  useEffect(() => {
    const handleFocus = () => {
      dispatch(fetchAssetsList({ query: canonicalKey }));
    };
    window.addEventListener("focus", handleFocus);
    return () => window.removeEventListener("focus", handleFocus);
  }, [dispatch, canonicalKey]);

  const refetch = useCallback(() => {
    return dispatch(fetchAssetsList({ query: canonicalKey, force: true }));
  }, [dispatch, canonicalKey]);

  return {
    ...listState,
    refetch,
  };
}

/**
 * Custom hook wrapping Redux single-asset detail fetching & stale-request cancellation.
 */
export function useItemDetail(id) {
  const dispatch = useDispatch();
  const selectDetail = useMemo(() => makeSelectAssetDetail(), []);
  const detailState = useSelector((state) => selectDetail(state, id));
  const cacheVersion = useSelector(selectAssetsCacheVersion);

  const inFlightRef = useRef({ id: null, promise: null });
  const mountedRef = useRef(true);

  useEffect(() => {
    if (!id && id !== 0) return;
    mountedRef.current = true;
    const key = String(id);

    if (
      inFlightRef.current.promise &&
      inFlightRef.current.id !== null &&
      inFlightRef.current.id !== key
    ) {
      inFlightRef.current.promise.abort();
    }

    const promise = dispatch(fetchAssetById({ id: key }));
    inFlightRef.current = { id: key, promise };

    return () => {
      mountedRef.current = false;
      setTimeout(() => {
        if (
          !mountedRef.current &&
          inFlightRef.current.promise === promise
        ) {
          promise.abort();
        }
      }, 0);
    };
  }, [dispatch, id, cacheVersion]);

  const refetch = useCallback(() => {
    if (!id && id !== 0) return;
    return dispatch(fetchAssetById({ id: String(id), force: true }));
  }, [dispatch, id]);

  return {
    ...detailState,
    refetch,
  };
}

/**
 * Fleet-wide summary hook for HomePage (reuses catalog slice + memoized selector).
 */
export function useFleetSummary() {
  const dispatch = useDispatch();
  const stats = useSelector(selectGlobalFleetMetrics);
  const catalogMeta = useSelector(selectCatalogMeta);
  const cacheVersion = useSelector(selectAssetsCacheVersion);

  useEffect(() => {
    dispatch(fetchFleetCatalog());
  }, [dispatch, cacheVersion]);

  const refetch = useCallback(() => {
    return dispatch(fetchFleetCatalog({ force: true }));
  }, [dispatch]);

  const isFetching = catalogMeta.status === "loading";
  const isLoading = !stats && (isFetching || catalogMeta.status === "idle");
  const isStale = catalogMeta.fetchedAt
    ? Boolean(
        catalogMeta.invalidated ||
          Date.now() - catalogMeta.fetchedAt >= STALE_TIME_MS
      )
    : false;

  return {
    stats,
    dataSource: catalogMeta.dataSource || "network",
    cachedAt: catalogMeta.cachedAt || null,
    dataUpdatedAt: catalogMeta.fetchedAt || 0,
    isLoading,
    isFetching,
    isStale,
    isOfflineError: Boolean(catalogMeta.isOfflineError),
    error: catalogMeta.error || null,
    refetch,
  };
}

/**
 * Redux mutation hooks returning async action dispatchers + pending flags.
 */
export function useAssetMutations(targetId = null) {
  const dispatch = useDispatch();
  const mutationState = useSelector(selectAssetsMutationState);

  const key = targetId !== null && targetId !== undefined ? String(targetId) : null;
  const isCreating = mutationState.createStatus === "loading";
  const isUpdating = key
    ? Boolean(mutationState.updatingById[key])
    : Object.keys(mutationState.updatingById).length > 0;
  const isDeleting = key
    ? Boolean(mutationState.deletingById[key])
    : Object.keys(mutationState.deletingById).length > 0;

  const createNewAsset = useCallback(
    (formData) => dispatch(createAsset(formData)).unwrap(),
    [dispatch]
  );

  const saveAssetChanges = useCallback(
    ({ id, changes }) => dispatch(updateAsset({ id, changes })).unwrap(),
    [dispatch]
  );

  const cycleStatus = useCallback(
    (id) => dispatch(cycleAssetStatus(id)).unwrap(),
    [dispatch]
  );

  const removeAsset = useCallback(
    (id) => dispatch(deleteAsset(id)).unwrap(),
    [dispatch]
  );

  return {
    createNewAsset,
    saveAssetChanges,
    cycleStatus,
    removeAsset,
    isCreating,
    isUpdating,
    isDeleting,
    mutationError: mutationState.error,
  };
}
