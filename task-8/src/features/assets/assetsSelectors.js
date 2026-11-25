import { createSelector } from "@reduxjs/toolkit";
import { STALE_TIME_MS, normalizeListQuery } from "./assetsUtils.js";

export const selectAssetsState = (state) => state.assets;
export const selectAssetEntities = (state) => state.assets.entities;
export const selectListCache = (state) => state.assets.listCache;
export const selectListStatusByKey = (state) => state.assets.listStatusByKey;
export const selectDetailMetaById = (state) => state.assets.detailMetaById;
export const selectCatalogMeta = (state) => state.assets.catalogMeta;
export const selectAssetsMutationState = (state) => state.assets.mutation;
export const selectAssetsCacheVersion = (state) => state.assets.cacheVersion;

export const selectAssetById = (state, id) =>
  state.assets.entities[Number(id)] || null;

/**
 * Memoized Selector #1: Materializes the full ordered catalog array from normalized entities.
 */
export const selectCatalogAssets = createSelector(
  [selectAssetEntities, selectCatalogMeta],
  (entities, catalogMeta) =>
    catalogMeta.ids.map((id) => entities[id]).filter(Boolean)
);

/**
 * Memoized Selector Factory #2: Resolves a paginated & filtered list query from normalized
 * entities + listCache[canonicalKey], avoiding unnecessary re-renders and array allocations.
 */
export const makeSelectAssetsListByQuery = () =>
  createSelector(
    [
      selectAssetEntities,
      selectListCache,
      selectListStatusByKey,
      (_state, query = "") => normalizeListQuery(query),
    ],
    (entities, listCache, listStatusByKey, canonicalKey) => {
      const cached = listCache[canonicalKey];
      const statusEntry = listStatusByKey[canonicalKey];

      const items = cached
        ? cached.ids.map((id) => entities[id]).filter(Boolean)
        : [];
      const isFetching = statusEntry?.status === "loading";
      const isLoading = !cached && (isFetching || !statusEntry);
      const isStale = cached
        ? Boolean(cached.invalidated || Date.now() - cached.fetchedAt >= STALE_TIME_MS)
        : false;

      return {
        canonicalKey,
        items,
        totalItems: cached?.total ?? 0,
        totalPages: cached?.totalPages ?? 1,
        page: cached?.page ?? 1,
        dataSource: cached?.dataSource ?? "network",
        cachedAt: cached?.cachedAt ?? null,
        dataUpdatedAt: cached?.fetchedAt ?? 0,
        isLoading,
        isFetching,
        isStale,
        isOfflineError: Boolean(statusEntry?.isOfflineError),
        error: statusEntry?.error ?? null,
      };
    }
  );

/**
 * Reusable parameterized selector for Asset Detail view (/items/:id).
 */
export const makeSelectAssetDetail = () =>
  createSelector(
    [
      selectAssetEntities,
      selectDetailMetaById,
      (_state, id) => String(id ?? ""),
    ],
    (entities, detailMetaById, key) => {
      const numericId = Number(key);
      const item = Number.isInteger(numericId) ? entities[numericId] || null : null;
      const meta = detailMetaById[key];

      const isFetching = meta?.status === "loading";
      const isMissing = Boolean(meta?.isMissing);
      const error = meta?.error ?? null;
      const isLoading = !item && !isMissing && !error && (isFetching || !meta);
      const isStale = meta?.fetchedAt
        ? Boolean(meta.invalidated || Date.now() - meta.fetchedAt >= STALE_TIME_MS)
        : false;

      return {
        item,
        dataSource: meta?.dataSource ?? "network",
        cachedAt: meta?.cachedAt ?? null,
        dataUpdatedAt: meta?.fetchedAt ?? 0,
        isLoading,
        isFetching,
        isStale,
        isMissing,
        isOfflineError: Boolean(meta?.isOfflineError),
        error: isMissing ? null : error,
      };
    }
  );
