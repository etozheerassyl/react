import { useEffect, useCallback } from "react";
import { useDispatch, useSelector } from "react-redux";
import { fetchFleetCatalog } from "../features/assets/assetsSlice.js";
import {
  selectCatalogMeta,
  selectAssetsCacheVersion,
} from "../features/assets/assetsSelectors.js";
import { STALE_TIME_MS } from "../features/assets/assetsUtils.js";
import {
  setDashboardCategory,
  setDashboardHealthTierFilter,
  toggleAcknowledgeAlert,
  clearAcknowledgedAlerts,
  resetDashboardFilters,
} from "../features/dashboard/dashboardSlice.js";
import {
  selectDashboardMetrics,
  selectDashboardCategory,
  selectDashboardHealthTierFilter,
  selectAcknowledgedAlertIds,
} from "../features/dashboard/dashboardSelectors.js";

export function useDashboard() {
  const dispatch = useDispatch();
  const selectedCategory = useSelector(selectDashboardCategory);
  const healthTierFilter = useSelector(selectDashboardHealthTierFilter);
  const acknowledgedAlertIds = useSelector(selectAcknowledgedAlertIds);
  const stats = useSelector(selectDashboardMetrics);
  const catalogMeta = useSelector(selectCatalogMeta);
  const cacheVersion = useSelector(selectAssetsCacheVersion);

  useEffect(() => {
    dispatch(fetchFleetCatalog());
  }, [dispatch, cacheVersion]);

  useEffect(() => {
    const handleFocus = () => {
      dispatch(fetchFleetCatalog());
    };
    window.addEventListener("focus", handleFocus);
    return () => window.removeEventListener("focus", handleFocus);
  }, [dispatch]);

  const refetch = useCallback(() => {
    return dispatch(fetchFleetCatalog({ force: true }));
  }, [dispatch]);

  const selectCategory = useCallback(
    (cat) => dispatch(setDashboardCategory(cat)),
    [dispatch]
  );

  const selectHealthTier = useCallback(
    (tier) => dispatch(setDashboardHealthTierFilter(tier)),
    [dispatch]
  );

  const toggleAlertAck = useCallback(
    (assetId) => dispatch(toggleAcknowledgeAlert(assetId)),
    [dispatch]
  );

  const clearAlertsAck = useCallback(
    () => dispatch(clearAcknowledgedAlerts()),
    [dispatch]
  );

  const resetFilters = useCallback(
    () => dispatch(resetDashboardFilters()),
    [dispatch]
  );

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
    selectedCategory,
    healthTierFilter,
    acknowledgedAlertIds,
    dataSource: catalogMeta.dataSource || "network",
    cachedAt: catalogMeta.cachedAt || null,
    dataUpdatedAt: catalogMeta.fetchedAt || 0,
    isLoading,
    isFetching,
    isStale,
    isOfflineError: Boolean(catalogMeta.isOfflineError),
    error: catalogMeta.error || null,
    refetch,
    selectCategory,
    selectHealthTier,
    toggleAlertAck,
    clearAlertsAck,
    resetFilters,
  };
}
