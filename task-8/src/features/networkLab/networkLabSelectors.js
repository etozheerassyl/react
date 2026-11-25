import { createSelector } from "@reduxjs/toolkit";
import { STALE_TIME_MS } from "../assets/assetsUtils.js";
import {
  selectListCache,
  selectListStatusByKey,
  selectDetailMetaById,
  selectCatalogMeta,
  selectAssetsCacheVersion,
} from "../assets/assetsSelectors.js";

export const selectNetworkLabState = (state) => state.networkLab;
export const selectApiLogs = (state) => state.networkLab.apiLogs;
export const selectApiConfig = (state) => state.networkLab.apiConfig;
export const selectRaceDemoState = (state) => state.networkLab.raceDemo;

/**
 * Memoized Selector #5: Builds a live snapshot of all cached Redux slice queries
 * (list queries, detail entries, and fleet catalog) for the Redux Cache Inspector.
 */
export const selectReduxCacheSnapshot = createSelector(
  [
    selectListCache,
    selectListStatusByKey,
    selectDetailMetaById,
    selectCatalogMeta,
    selectAssetsCacheVersion,
  ],
  (listCache, listStatusByKey, detailMetaById, catalogMeta) => {
    const entries = [];
    const now = Date.now();

    if (catalogMeta.fetchedAt > 0 || catalogMeta.status !== "idle") {
      entries.push({
        queryHash: "assets/catalog",
        queryKey: ["assets", "catalog", { count: catalogMeta.ids.length }],
        status:
          catalogMeta.status === "succeeded"
            ? "success"
            : catalogMeta.status === "failed"
              ? "error"
              : "pending",
        isStale: Boolean(
          catalogMeta.invalidated || now - catalogMeta.fetchedAt >= STALE_TIME_MS
        ),
        dataSource: catalogMeta.dataSource || "network",
        dataUpdatedAt: catalogMeta.fetchedAt || null,
      });
    }

    Object.entries(listCache).forEach(([key, entry]) => {
      if (!entry) return;
      const statusMeta = listStatusByKey[key];
      entries.push({
        queryHash: `assets/list?${key}`,
        queryKey: ["assets", "list", key || "default"],
        status:
          statusMeta?.status === "loading"
            ? "pending"
            : statusMeta?.status === "failed"
              ? "error"
              : "success",
        isStale: Boolean(
          entry.invalidated || now - entry.fetchedAt >= STALE_TIME_MS
        ),
        dataSource: entry.dataSource || "network",
        dataUpdatedAt: entry.fetchedAt || null,
      });
    });

    Object.entries(detailMetaById).forEach(([id, meta]) => {
      if (!meta || (!meta.fetchedAt && meta.status === "idle")) return;
      entries.push({
        queryHash: `assets/detail/${id}`,
        queryKey: ["assets", "detail", id],
        status:
          meta.status === "succeeded"
            ? "success"
            : meta.status === "failed"
              ? "error"
              : "pending",
        isStale: Boolean(
          meta.invalidated ||
            !meta.fetchedAt ||
            now - meta.fetchedAt >= STALE_TIME_MS
        ),
        dataSource: meta.dataSource || "network",
        dataUpdatedAt: meta.fetchedAt || null,
      });
    });

    return entries;
  }
);

/**
 * Memoized Selector #6: Aggregates live API log telemetry metrics.
 */
export const selectNetworkTelemetryStats = createSelector(
  [selectApiLogs],
  (logs) => {
    let successCount = 0;
    let errorCount = 0;
    let abortedCount = 0;
    let retryCount = 0;

    for (const entry of logs) {
      if (entry.type === "request_success") successCount += 1;
      else if (entry.type === "request_failed") errorCount += 1;
      else if (entry.type === "request_aborted") abortedCount += 1;
      else if (entry.type === "request_retry") retryCount += 1;
    }

    return {
      totalEvents: logs.length,
      successCount,
      errorCount,
      abortedCount,
      retryCount,
    };
  }
);
