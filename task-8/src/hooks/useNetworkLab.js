import { useCallback } from "react";
import { useDispatch, useSelector } from "react-redux";
import { CACHE_POLICY } from "../services/settings.js";
import {
  resetAssetsDatabase,
  invalidateAllAssets,
} from "../features/assets/assetsSlice.js";
import { selectAssetsMutationState } from "../features/assets/assetsSelectors.js";
import {
  updateNetworkConfig,
  clearApiLogs,
  runRaceConditionSimulation,
} from "../features/networkLab/networkLabSlice.js";
import {
  selectApiLogs,
  selectApiConfig,
  selectRaceDemoState,
  selectReduxCacheSnapshot,
  selectNetworkTelemetryStats,
} from "../features/networkLab/networkLabSelectors.js";

export function useNetworkLab() {
  const dispatch = useDispatch();
  const apiLogs = useSelector(selectApiLogs);
  const apiConfig = useSelector(selectApiConfig);
  const cacheEntries = useSelector(selectReduxCacheSnapshot);
  const telemetryStats = useSelector(selectNetworkTelemetryStats);
  const raceDemo = useSelector(selectRaceDemoState);
  const mutationState = useSelector(selectAssetsMutationState);

  const updateApiConfig = useCallback(
    (newCfg) => {
      dispatch(updateNetworkConfig(newCfg));
    },
    [dispatch]
  );

  const resetDatabase = useCallback(
    () => dispatch(resetAssetsDatabase()).unwrap(),
    [dispatch]
  );

  const invalidateCache = useCallback(() => {
    dispatch(invalidateAllAssets());
  }, [dispatch]);

  const triggerRaceDemo = useCallback(() => {
    dispatch(runRaceConditionSimulation());
  }, [dispatch]);

  const clearLogs = useCallback(() => {
    dispatch(clearApiLogs());
  }, [dispatch]);

  return {
    apiLogs,
    apiConfig,
    cacheEntries,
    telemetryStats,
    cachePolicy: CACHE_POLICY,
    updateApiConfig,
    resetDatabase,
    isResettingDb: mutationState.resetStatus === "loading",
    invalidateCache,
    triggerRaceDemo,
    isTestingRaceCondition: raceDemo.status === "loading",
    raceTestLogs: raceDemo.logs,
    clearLogs,
  };
}
