import { createSlice, createAsyncThunk } from "@reduxjs/toolkit";
import {
  getItemsList,
  getItemById,
  getCatalogSnapshot,
  createItem,
  updateItem,
  deleteItem,
  resetDatabase,
} from "../../services/service.js";
import {
  STALE_TIME_MS,
  normalizeListQuery,
  executeWithRetry,
} from "./assetsUtils.js";

const STATUS_CYCLE = [
  "Active",
  "In Maintenance",
  "Deploying",
  "Standby",
  "Decommissioned",
];

function isEntryFresh(entry) {
  if (!entry || entry.invalidated || !entry.fetchedAt) return false;
  return Date.now() - entry.fetchedAt < STALE_TIME_MS;
}

/**
 * Helper dispatched after mutations so any active/previously-loaded list and catalog
 * views re-fetch synchronized server/change-set totals immediately.
 */
async function refreshActiveAssetQueries(thunkAPI) {
  const state = thunkAPI.getState();
  const tasks = [];

  const activeQuery = state.assets.activeListQuery;
  if (activeQuery !== null) {
    tasks.push(
      thunkAPI.dispatch(fetchAssetsList({ query: activeQuery, force: true }))
    );
  }

  if (state.assets.catalogMeta.fetchedAt > 0 || state.assets.catalogMeta.status !== "idle") {
    tasks.push(thunkAPI.dispatch(fetchFleetCatalog({ force: true })));
  }

  await Promise.allSettled(tasks);
}

/* -------------------------------------------------------------------------- */
/* Async Thunks                                                               */
/* -------------------------------------------------------------------------- */

/**
 * 1. List Fetching Thunk: Paginated, searched, filtered & sorted telemetry assets.
 *    Supports deduplication, 30s freshness window, AbortSignal cancellation,
 *    transient error retry, and stale requestId protection.
 */
export const fetchAssetsList = createAsyncThunk(
  "assets/fetchList",
  async (arg = {}, thunkAPI) => {
    const rawQuery = typeof arg === "string" ? arg : arg?.query || "";
    const canonicalKey = normalizeListQuery(rawQuery);
    const pinnedIds = thunkAPI.getState()?.watchlist?.pinnedIds || [];

    try {
      const response = await executeWithRetry(
        `GET /api/assets.json${canonicalKey ? `?${canonicalKey}` : ""}`,
        () =>
          getItemsList(canonicalKey, {
            signal: thunkAPI.signal,
            pinnedIds,
          }),
        { retries: 1, retryDelayMs: 300, signal: thunkAPI.signal }
      );

      return {
        canonicalKey,
        items: response.data || [],
        total: response.total ?? 0,
        page: response.page ?? 1,
        limit: response.limit ?? 6,
        totalPages: response.totalPages ?? 1,
        meta: response.meta || { source: "network", cachedAt: null, receivedAt: Date.now() },
        fetchedAt: Date.now(),
      };
    } catch (error) {
      if (error?.name === "AbortError") throw error;
      return thunkAPI.rejectWithValue({
        canonicalKey,
        message: error?.message || "Failed to load telemetry assets registry.",
        isOffline: Boolean(error?.isOffline),
      });
    }
  },
  {
    condition: (arg = {}, { getState }) => {
      const force = typeof arg === "object" && Boolean(arg?.force);
      if (force) return true;

      const rawQuery = typeof arg === "string" ? arg : arg?.query || "";
      const canonicalKey = normalizeListQuery(rawQuery);
      const { assets } = getState();
      const queryMeta = assets.listStatusByKey[canonicalKey];
      const cached = assets.listCache[canonicalKey];

      if (queryMeta?.status === "loading") {
        return false;
      }
      if (isEntryFresh(cached)) {
        return false;
      }
      return true;
    },
  }
);

/**
 * 2. Details Fetching Thunk: Single asset specifications by ID (/items/:id).
 */
export const fetchAssetById = createAsyncThunk(
  "assets/fetchById",
  async (arg, thunkAPI) => {
    const rawId = typeof arg === "object" ? arg?.id : arg;
    const key = String(rawId ?? "");

    try {
      const response = await executeWithRetry(
        `GET /api/assets/${key}.json`,
        () => getItemById(rawId, { signal: thunkAPI.signal }),
        { retries: 1, retryDelayMs: 300, signal: thunkAPI.signal }
      );

      return {
        key,
        item: response.item,
        meta: response.meta || { source: "network", cachedAt: null, receivedAt: Date.now() },
        fetchedAt: Date.now(),
      };
    } catch (error) {
      if (error?.name === "AbortError") throw error;
      const message = error?.message || `Failed to load Asset #${key}.`;
      const isMissing =
        message.includes("not found") || message.includes("Invalid asset");

      return thunkAPI.rejectWithValue({
        key,
        message,
        isOffline: Boolean(error?.isOffline),
        isMissing,
      });
    }
  },
  {
    condition: (arg, { getState }) => {
      const rawId = typeof arg === "object" ? arg?.id : arg;
      const force = typeof arg === "object" && Boolean(arg?.force);
      if (!rawId && rawId !== 0) return false;
      if (force) return true;

      const key = String(rawId);
      const numericId = Number(rawId);
      const { assets } = getState();
      const detailMeta = assets.detailMetaById[key];

      if (detailMeta?.status === "loading") {
        return false;
      }
      if (assets.entities[numericId] && isEntryFresh(detailMeta)) {
        return false;
      }
      return true;
    },
  }
);

/**
 * 3. Fleet Catalog Fetching Thunk: Powers Home & Operations Dashboard derived selectors
 *    without duplicating per-category API calls.
 */
export const fetchFleetCatalog = createAsyncThunk(
  "assets/fetchCatalog",
  async (_arg = {}, thunkAPI) => {
    try {
      const response = await executeWithRetry(
        "GET /api/assets.json (catalog)",
        () => getCatalogSnapshot({ signal: thunkAPI.signal }),
        { retries: 1, retryDelayMs: 300, signal: thunkAPI.signal }
      );

      return {
        items: response.items || [],
        meta: response.meta || { source: "network", cachedAt: null, receivedAt: Date.now() },
        fetchedAt: Date.now(),
      };
    } catch (error) {
      if (error?.name === "AbortError") throw error;
      return thunkAPI.rejectWithValue({
        message: error?.message || "Failed to load fleet telemetry catalog.",
        isOffline: Boolean(error?.isOffline),
      });
    }
  },
  {
    condition: (arg = {}, { getState }) => {
      const force = Boolean(arg?.force);
      if (force) return true;

      const { catalogMeta } = getState().assets;
      if (catalogMeta.status === "loading") {
        return false;
      }
      if (isEntryFresh(catalogMeta)) {
        return false;
      }
      return true;
    },
  }
);

/**
 * 4. Mutation Thunk: Create a new telemetry asset & refresh affected views.
 */
export const createAsset = createAsyncThunk(
  "assets/create",
  async (formData, thunkAPI) => {
    try {
      const created = await createItem(formData);
      setTimeout(() => {
        refreshActiveAssetQueries(thunkAPI);
      }, 0);
      return created;
    } catch (error) {
      return thunkAPI.rejectWithValue(
        error?.message || "Failed to register new telemetry asset."
      );
    }
  }
);

/**
 * 5. Mutation Thunk: Update asset specifications & refresh affected views.
 */
export const updateAsset = createAsyncThunk(
  "assets/update",
  async ({ id, changes }, thunkAPI) => {
    try {
      const updated = await updateItem(id, changes);
      setTimeout(() => {
        refreshActiveAssetQueries(thunkAPI);
      }, 0);
      return updated;
    } catch (error) {
      return thunkAPI.rejectWithValue(
        error?.message || `Failed to update Asset #${id}.`
      );
    }
  }
);

/**
 * 6. Business Operation Thunk: Cycle an asset's operational status through the SLA state machine.
 */
export const cycleAssetStatus = createAsyncThunk(
  "assets/cycleStatus",
  async (id, thunkAPI) => {
    const numericId = Number(id);
    const current = thunkAPI.getState().assets.entities[numericId];
    if (!current) {
      return thunkAPI.rejectWithValue(`Asset #${id} is not loaded in state.`);
    }

    const currentIdx = STATUS_CYCLE.indexOf(current.status);
    const nextStatus = STATUS_CYCLE[(currentIdx + 1) % STATUS_CYCLE.length];

    try {
      const updated = await updateItem(numericId, { status: nextStatus });
      setTimeout(() => {
        refreshActiveAssetQueries(thunkAPI);
      }, 0);
      return updated;
    } catch (error) {
      return thunkAPI.rejectWithValue(
        error?.message || `Failed to transition status for Asset #${id}.`
      );
    }
  }
);

/**
 * 7. Mutation Thunk: Decommission (delete) an asset & refresh affected views.
 */
export const deleteAsset = createAsyncThunk(
  "assets/delete",
  async (id, thunkAPI) => {
    try {
      const result = await deleteItem(id);
      setTimeout(() => {
        refreshActiveAssetQueries(thunkAPI);
      }, 0);
      return result.id;
    } catch (error) {
      return thunkAPI.rejectWithValue(
        error?.message || `Failed to decommission Asset #${id}.`
      );
    }
  }
);

/**
 * 8. Business Operation Thunk: Reset local change-set back to seed telemetry catalog.
 */
export const resetAssetsDatabase = createAsyncThunk(
  "assets/resetDatabase",
  async (_, thunkAPI) => {
    try {
      await resetDatabase();
      setTimeout(() => {
        refreshActiveAssetQueries(thunkAPI);
      }, 0);
      return { resetAt: Date.now() };
    } catch (error) {
      return thunkAPI.rejectWithValue(
        error?.message || "Failed to reset telemetry database."
      );
    }
  }
);

/* -------------------------------------------------------------------------- */
/* Slice Definition                                                           */
/* -------------------------------------------------------------------------- */

const initialState = {
  // Single normalized source of truth for asset records (no duplicated objects across slices)
  entities: {},
  // Paginated query cache storing ID references + pagination metadata per canonical query string
  listCache: {},
  listStatusByKey: {},
  activeListQuery: null,
  // Per-ID detail fetch status & metadata (reads record from entities[id])
  detailMetaById: {},
  // Full catalog IDs & status for Dashboard / Home derived analytics
  catalogMeta: {
    ids: [],
    status: "idle",
    error: null,
    isOfflineError: false,
    dataSource: "network",
    cachedAt: null,
    fetchedAt: 0,
    invalidated: false,
    requestId: null,
  },
  // Mutation tracking
  mutation: {
    createStatus: "idle",
    updatingById: {},
    deletingById: {},
    resetStatus: "idle",
    error: null,
    lastMutatedAt: null,
  },
  cacheVersion: 1,
};

function markListAndCatalogInvalidated(state) {
  Object.values(state.listCache).forEach((entry) => {
    if (entry) entry.invalidated = true;
  });
  state.catalogMeta.invalidated = true;
  state.cacheVersion += 1;
}

const assetsSlice = createSlice({
  name: "assets",
  initialState,
  reducers: {
    setActiveListQuery(state, action) {
      state.activeListQuery = normalizeListQuery(action.payload || "");
    },
    invalidateAllAssets(state) {
      markListAndCatalogInvalidated(state);
      Object.values(state.detailMetaById).forEach((meta) => {
        if (meta) meta.invalidated = true;
      });
    },
    clearAssetMutationError(state) {
      state.mutation.error = null;
    },
  },
  extraReducers: (builder) => {
    builder
      /* ---------------- fetchAssetsList ---------------- */
      .addCase(fetchAssetsList.pending, (state, action) => {
        const rawQuery =
          typeof action.meta.arg === "string"
            ? action.meta.arg
            : action.meta.arg?.query || "";
        const canonicalKey = normalizeListQuery(rawQuery);
        state.activeListQuery = canonicalKey;
        state.listStatusByKey[canonicalKey] = {
          status: "loading",
          error: null,
          isOfflineError: false,
          requestId: action.meta.requestId,
        };
      })
      .addCase(fetchAssetsList.fulfilled, (state, action) => {
        const {
          canonicalKey,
          items,
          total,
          page,
          limit,
          totalPages,
          meta,
          fetchedAt,
        } = action.payload;

        const currentStatus = state.listStatusByKey[canonicalKey];
        if (currentStatus && currentStatus.requestId !== action.meta.requestId) {
          return; // Ignore stale response superseded by newer request
        }

        const ids = [];
        for (const item of items) {
          state.entities[item.id] = {
            ...(state.entities[item.id] || {}),
            ...item,
          };
          ids.push(item.id);
        }

        state.listCache[canonicalKey] = {
          ids,
          total,
          page,
          limit,
          totalPages,
          dataSource: meta?.source || "network",
          cachedAt: meta?.cachedAt || null,
          fetchedAt,
          invalidated: false,
        };

        state.listStatusByKey[canonicalKey] = {
          status: "succeeded",
          error: null,
          isOfflineError: false,
          requestId: null,
        };
      })
      .addCase(fetchAssetsList.rejected, (state, action) => {
        const rawQuery =
          typeof action.meta.arg === "string"
            ? action.meta.arg
            : action.meta.arg?.query || "";
        const canonicalKey = normalizeListQuery(rawQuery);
        const currentStatus = state.listStatusByKey[canonicalKey];

        if (currentStatus && currentStatus.requestId !== action.meta.requestId) {
          return; // Newer request already in flight
        }

        if (action.meta.aborted) {
          state.listStatusByKey[canonicalKey] = {
            status: state.listCache[canonicalKey] ? "succeeded" : "idle",
            error: null,
            isOfflineError: false,
            requestId: null,
          };
          return;
        }

        state.listStatusByKey[canonicalKey] = {
          status: "failed",
          error:
            action.payload?.message ||
            action.error?.message ||
            "Error querying telemetry registry.",
          isOfflineError: Boolean(action.payload?.isOffline),
          requestId: null,
        };
      })

      /* ---------------- fetchAssetById ---------------- */
      .addCase(fetchAssetById.pending, (state, action) => {
        const rawId =
          typeof action.meta.arg === "object"
            ? action.meta.arg?.id
            : action.meta.arg;
        const key = String(rawId ?? "");
        const prev = state.detailMetaById[key];

        state.detailMetaById[key] = {
          ...(prev || {}),
          status: "loading",
          error: null,
          isMissing: false,
          isOfflineError: false,
          requestId: action.meta.requestId,
        };
      })
      .addCase(fetchAssetById.fulfilled, (state, action) => {
        const { key, item, meta, fetchedAt } = action.payload;
        const current = state.detailMetaById[key];
        if (current?.requestId && current.requestId !== action.meta.requestId) {
          return; // Ignore stale response
        }

        state.entities[item.id] = item;
        state.detailMetaById[key] = {
          status: "succeeded",
          error: null,
          isMissing: false,
          isOfflineError: false,
          dataSource: meta?.source || "network",
          cachedAt: meta?.cachedAt || null,
          fetchedAt,
          invalidated: false,
          requestId: null,
        };
      })
      .addCase(fetchAssetById.rejected, (state, action) => {
        const rawId =
          typeof action.meta.arg === "object"
            ? action.meta.arg?.id
            : action.meta.arg;
        const key = String(rawId ?? "");
        const current = state.detailMetaById[key];

        if (current?.requestId && current.requestId !== action.meta.requestId) {
          return;
        }

        if (action.meta.aborted) {
          state.detailMetaById[key] = {
            ...(current || {}),
            status: current?.fetchedAt ? "succeeded" : "idle",
            requestId: null,
          };
          return;
        }

        const isMissing = Boolean(action.payload?.isMissing);
        state.detailMetaById[key] = {
          ...(current || {}),
          status: "failed",
          isMissing,
          isOfflineError: Boolean(action.payload?.isOffline),
          error: isMissing
            ? null
            : action.payload?.message ||
              action.error?.message ||
              "Failed to load asset specifications.",
          requestId: null,
        };
      })

      /* ---------------- fetchFleetCatalog ---------------- */
      .addCase(fetchFleetCatalog.pending, (state, action) => {
        state.catalogMeta.status = "loading";
        state.catalogMeta.error = null;
        state.catalogMeta.isOfflineError = false;
        state.catalogMeta.requestId = action.meta.requestId;
      })
      .addCase(fetchFleetCatalog.fulfilled, (state, action) => {
        if (
          state.catalogMeta.requestId &&
          state.catalogMeta.requestId !== action.meta.requestId
        ) {
          return;
        }

        const { items, meta, fetchedAt } = action.payload;
        const ids = [];
        for (const item of items) {
          state.entities[item.id] = item;
          ids.push(item.id);
        }

        state.catalogMeta = {
          ids,
          status: "succeeded",
          error: null,
          isOfflineError: false,
          dataSource: meta?.source || "network",
          cachedAt: meta?.cachedAt || null,
          fetchedAt,
          invalidated: false,
          requestId: null,
        };
      })
      .addCase(fetchFleetCatalog.rejected, (state, action) => {
        if (
          state.catalogMeta.requestId &&
          state.catalogMeta.requestId !== action.meta.requestId
        ) {
          return;
        }

        if (action.meta.aborted) {
          state.catalogMeta.status = state.catalogMeta.fetchedAt
            ? "succeeded"
            : "idle";
          state.catalogMeta.requestId = null;
          return;
        }

        state.catalogMeta.status = "failed";
        state.catalogMeta.error =
          action.payload?.message ||
          action.error?.message ||
          "Failed to load fleet catalog.";
        state.catalogMeta.isOfflineError = Boolean(action.payload?.isOffline);
        state.catalogMeta.requestId = null;
      })

      /* ---------------- createAsset ---------------- */
      .addCase(createAsset.pending, (state) => {
        state.mutation.createStatus = "loading";
        state.mutation.error = null;
      })
      .addCase(createAsset.fulfilled, (state, action) => {
        const created = action.payload;
        state.mutation.createStatus = "succeeded";
        state.mutation.lastMutatedAt = Date.now();
        state.entities[created.id] = created;
        if (!state.catalogMeta.ids.includes(created.id)) {
          state.catalogMeta.ids.push(created.id);
        }
        state.detailMetaById[String(created.id)] = {
          status: "succeeded",
          error: null,
          isMissing: false,
          isOfflineError: false,
          dataSource: "local",
          cachedAt: null,
          fetchedAt: Date.now(),
          invalidated: false,
          requestId: null,
        };
        markListAndCatalogInvalidated(state);
      })
      .addCase(createAsset.rejected, (state, action) => {
        state.mutation.createStatus = "failed";
        state.mutation.error =
          action.payload || action.error?.message || "Failed to create asset.";
      })

      /* ---------------- updateAsset & cycleAssetStatus ---------------- */
      .addCase(updateAsset.pending, (state, action) => {
        const key = String(action.meta.arg?.id);
        state.mutation.updatingById[key] = true;
        state.mutation.error = null;
      })
      .addCase(updateAsset.fulfilled, (state, action) => {
        const updated = action.payload;
        const key = String(updated.id);
        delete state.mutation.updatingById[key];
        state.mutation.lastMutatedAt = Date.now();
        state.entities[updated.id] = updated;
        state.detailMetaById[key] = {
          ...(state.detailMetaById[key] || {}),
          status: "succeeded",
          error: null,
          isMissing: false,
          isOfflineError: false,
          dataSource: "local",
          cachedAt: null,
          fetchedAt: Date.now(),
          invalidated: false,
          requestId: null,
        };
        markListAndCatalogInvalidated(state);
      })
      .addCase(updateAsset.rejected, (state, action) => {
        const key = String(action.meta.arg?.id);
        delete state.mutation.updatingById[key];
        state.mutation.error =
          action.payload || action.error?.message || "Failed to update asset.";
      })
      .addCase(cycleAssetStatus.pending, (state, action) => {
        const key = String(action.meta.arg);
        state.mutation.updatingById[key] = true;
        state.mutation.error = null;
      })
      .addCase(cycleAssetStatus.fulfilled, (state, action) => {
        const updated = action.payload;
        const key = String(updated.id);
        delete state.mutation.updatingById[key];
        state.mutation.lastMutatedAt = Date.now();
        state.entities[updated.id] = updated;
        state.detailMetaById[key] = {
          ...(state.detailMetaById[key] || {}),
          status: "succeeded",
          error: null,
          isMissing: false,
          isOfflineError: false,
          dataSource: "local",
          cachedAt: null,
          fetchedAt: Date.now(),
          invalidated: false,
          requestId: null,
        };
        markListAndCatalogInvalidated(state);
      })
      .addCase(cycleAssetStatus.rejected, (state, action) => {
        const key = String(action.meta.arg);
        delete state.mutation.updatingById[key];
        state.mutation.error =
          action.payload || action.error?.message || "Failed to cycle status.";
      })

      /* ---------------- deleteAsset ---------------- */
      .addCase(deleteAsset.pending, (state, action) => {
        const key = String(action.meta.arg);
        state.mutation.deletingById[key] = true;
        state.mutation.error = null;
      })
      .addCase(deleteAsset.fulfilled, (state, action) => {
        const deletedId = Number(action.payload);
        const key = String(deletedId);
        delete state.mutation.deletingById[key];
        state.mutation.lastMutatedAt = Date.now();
        delete state.entities[deletedId];
        delete state.detailMetaById[key];
        state.catalogMeta.ids = state.catalogMeta.ids.filter(
          (id) => id !== deletedId
        );
        Object.values(state.listCache).forEach((entry) => {
          if (entry) {
            entry.ids = entry.ids.filter((id) => id !== deletedId);
            entry.invalidated = true;
          }
        });
        state.catalogMeta.invalidated = true;
        state.cacheVersion += 1;
      })
      .addCase(deleteAsset.rejected, (state, action) => {
        const key = String(action.meta.arg);
        delete state.mutation.deletingById[key];
        state.mutation.error =
          action.payload || action.error?.message || "Failed to delete asset.";
      })

      /* ---------------- resetAssetsDatabase ---------------- */
      .addCase(resetAssetsDatabase.pending, (state) => {
        state.mutation.resetStatus = "loading";
        state.mutation.error = null;
      })
      .addCase(resetAssetsDatabase.fulfilled, (state) => {
        state.mutation.resetStatus = "succeeded";
        state.mutation.lastMutatedAt = Date.now();
        state.listCache = {};
        state.detailMetaById = {};
        state.catalogMeta.invalidated = true;
        state.cacheVersion += 1;
      })
      .addCase(resetAssetsDatabase.rejected, (state, action) => {
        state.mutation.resetStatus = "failed";
        state.mutation.error =
          action.payload || action.error?.message || "Failed to reset database.";
      })

      /* -------- Cross-slice: Watchlist pin changes invalidate watchlist=true lists -------- */
      .addMatcher(
        (action) => action.type === "watchlist/toggleAsset/fulfilled",
        (state) => {
          Object.entries(state.listCache).forEach(([key, entry]) => {
            if (key.includes("watchlist=true") && entry) {
              entry.invalidated = true;
            }
          });
          state.cacheVersion += 1;
        }
      );
  },
});

export const {
  setActiveListQuery,
  invalidateAllAssets,
  clearAssetMutationError,
} = assetsSlice.actions;

export default assetsSlice.reducer;
