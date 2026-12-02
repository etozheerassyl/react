/**
 * Redux Slice — Primary Entity: Autonomous Robotic Units (`robots`).
 *
 * Features:
 * - Normalized `entities` dictionary + query-keyed `listCache` (`30s` TTL)
 * - `condition` check prevents duplicate requests for unchanged query parameters
 * - `thunkAPI.signal` + `activeRequestId` prevents stale/out-of-order responses
 *   from overwriting newer search or filter results
 */
import { createAsyncThunk, createSelector, createSlice } from '@reduxjs/toolkit';
import { DEFAULT_ROBOT_QUERY } from '../../models/schemas.js';
import { isAbortError } from '../../services/apiClient.js';
import {
  buildQueryParamsString,
  fetchFleetSnapshot,
  fetchRobotsList,
  normalizeRobotQuery,
  resetRobotTelemetryPatches,
  serviceRobotUnit,
} from '../../services/robotsService.js';

const LIST_CACHE_TTL_MS = 30_000;

export function getCanonicalRobotQueryKey(rawQuery, favoriteIds = []) {
  const normalized = normalizeRobotQuery(rawQuery);
  const baseKey = buildQueryParamsString(normalized);
  if (normalized.favoritesOnly) {
    const favSig = [...favoriteIds].sort((a, b) => a - b).join(',');
    return `${baseKey}&_favSig=${favSig}`;
  }
  return baseKey;
}

export const fetchRobotsListThunk = createAsyncThunk(
  'robots/fetchList',
  async ({ query, force = false }, thunkAPI) => {
    const state = thunkAPI.getState();
    const favoriteIds = state.profile.data.favoriteRobotIds || [];
    const response = await fetchRobotsList(query, {
      signal: thunkAPI.signal,
      favoriteIds,
    });
    const cacheKey = getCanonicalRobotQueryKey(response.query, favoriteIds);
    return {
      ...response,
      requestedKey: getCanonicalRobotQueryKey(query, favoriteIds),
      cacheKey,
      force,
    };
  },
  {
    condition: ({ query, force = false }, { getState }) => {
      if (force) return true;
      const state = getState();
      const favoriteIds = state.profile.data.favoriteRobotIds || [];
      const key = getCanonicalRobotQueryKey(query, favoriteIds);
      const cached = state.robots.listCache[key];
      // Prevent duplicate in-flight or fresh cached requests for unchanged queries
      if (state.robots.inFlightKeys[key]) {
        return false;
      }
      if (
        cached &&
        !cached.stale &&
        Date.now() - cached.fetchedAt < LIST_CACHE_TTL_MS
      ) {
        return false;
      }
      return true;
    },
  }
);

export const fetchFleetSnapshotThunk = createAsyncThunk(
  'robots/fetchSnapshot',
  async ({ force = false } = {}, thunkAPI) => {
    return fetchFleetSnapshot({ signal: thunkAPI.signal, force });
  },
  {
    condition: ({ force = false } = {}, { getState }) => {
      if (force) return true;
      const { snapshotStatus, snapshotFetchedAt, snapshotStale } = getState().robots;
      if (snapshotStatus === 'loading') return false;
      if (!snapshotStale && snapshotFetchedAt && Date.now() - snapshotFetchedAt < LIST_CACHE_TTL_MS) {
        return false;
      }
      return true;
    },
  }
);

export const serviceRobotUnitThunk = createAsyncThunk(
  'robots/serviceUnit',
  async (robotId) => {
    return serviceRobotUnit(robotId);
  }
);

export const resetFleetTelemetryThunk = createAsyncThunk(
  'robots/resetTelemetry',
  async (_, { dispatch }) => {
    await resetRobotTelemetryPatches();
    await dispatch(fetchFleetSnapshotThunk({ force: true }));
    return true;
  }
);

const initialState = {
  entities: {},
  allIds: [],
  listCache: {},
  inFlightKeys: {},
  latestRequestId: null,
  activeQueryKey: getCanonicalRobotQueryKey(DEFAULT_ROBOT_QUERY),
  listStatus: 'idle',
  listError: null,
  lastSource: 'network',
  snapshotStatus: 'idle',
  snapshotError: null,
  snapshotFetchedAt: null,
  snapshotStale: true,
  servicingById: {},
};

const robotsSlice = createSlice({
  name: 'robots',
  initialState,
  reducers: {
    setActiveRobotQueryKey(state, action) {
      state.activeQueryKey = action.payload;
    },
    invalidateRobotsCache(state) {
      state.snapshotStale = true;
      Object.values(state.listCache).forEach((entry) => {
        entry.stale = true;
      });
    },
    upsertRobotEntity(state, action) {
      const robot = action.payload;
      if (robot?.id) {
        state.entities[robot.id] = {
          ...(state.entities[robot.id] || {}),
          ...robot,
        };
      }
    },
  },
  extraReducers: (builder) => {
    builder
      .addCase(fetchRobotsListThunk.pending, (state, action) => {
        const favIds = [];
        const reqKey = getCanonicalRobotQueryKey(action.meta.arg.query, favIds);
        state.inFlightKeys[reqKey] = action.meta.requestId;
        state.latestRequestId = action.meta.requestId;
        state.listStatus = 'loading';
        state.listError = null;
      })
      .addCase(fetchRobotsListThunk.fulfilled, (state, action) => {
        const { data, total, page, limit, totalPages, query, cacheKey, requestedKey, source, fetchedAt } =
          action.payload;
        delete state.inFlightKeys[requestedKey];
        delete state.inFlightKeys[cacheKey];

        data.forEach((robot) => {
          state.entities[robot.id] = {
            ...(state.entities[robot.id] || {}),
            ...robot,
          };
        });

        const slot = {
          ids: data.map((r) => r.id),
          total,
          page,
          limit,
          totalPages,
          query,
          source,
          fetchedAt,
          stale: false,
        };
        state.listCache[cacheKey] = slot;
        state.listCache[requestedKey] = slot;

        // Guard against out-of-order responses overwriting newer queries
        if (state.latestRequestId === action.meta.requestId) {
          state.activeQueryKey = cacheKey;
          state.listStatus = 'succeeded';
          state.listError = null;
          state.lastSource = source;
        }
      })
      .addCase(fetchRobotsListThunk.rejected, (state, action) => {
        const reqKey = getCanonicalRobotQueryKey(action.meta.arg.query);
        delete state.inFlightKeys[reqKey];

        if (action.meta.aborted || isAbortError(action.error)) {
          return;
        }
        if (state.latestRequestId === action.meta.requestId) {
          state.listStatus = 'failed';
          state.listError =
            action.error?.message || 'Failed to fetch robotic units catalog.';
        }
      })
      .addCase(fetchFleetSnapshotThunk.pending, (state) => {
        state.snapshotStatus = 'loading';
        state.snapshotError = null;
      })
      .addCase(fetchFleetSnapshotThunk.fulfilled, (state, action) => {
        const { data, source, fetchedAt } = action.payload;
        state.allIds = data.map((r) => r.id);
        data.forEach((robot) => {
          state.entities[robot.id] = {
            ...(state.entities[robot.id] || {}),
            ...robot,
          };
        });
        state.snapshotStatus = 'succeeded';
        state.snapshotFetchedAt = fetchedAt;
        state.snapshotStale = false;
        state.lastSource = source;
      })
      .addCase(fetchFleetSnapshotThunk.rejected, (state, action) => {
        if (action.meta.aborted || isAbortError(action.error)) return;
        state.snapshotStatus = 'failed';
        state.snapshotError = action.error?.message || 'Unable to load fleet telemetry.';
      })
      .addCase(serviceRobotUnitThunk.pending, (state, action) => {
        state.servicingById[action.meta.arg] = true;
      })
      .addCase(serviceRobotUnitThunk.fulfilled, (state, action) => {
        const updated = action.payload;
        delete state.servicingById[updated.id];
        state.entities[updated.id] = {
          ...(state.entities[updated.id] || {}),
          ...updated,
        };
        state.snapshotStale = true;
        Object.values(state.listCache).forEach((entry) => {
          entry.stale = true;
        });
      })
      .addCase(serviceRobotUnitThunk.rejected, (state, action) => {
        delete state.servicingById[action.meta.arg];
      });
  },
});

export const {
  setActiveRobotQueryKey,
  invalidateRobotsCache,
  upsertRobotEntity,
} = robotsSlice.actions;

export const selectRobotsState = (state) => state.robots;
export const selectRobotEntities = (state) => state.robots.entities;

export const selectAllCatalogRobots = createSelector(
  [(state) => state.robots.allIds, selectRobotEntities],
  (allIds, entities) => allIds.map((id) => entities[id]).filter(Boolean)
);

export const makeSelectRobotsByQueryKey = () =>
  createSelector(
    [
      selectRobotsState,
      (_, queryKey) => queryKey,
    ],
    (robotsState, queryKey) => {
      const slot = robotsState.listCache[queryKey] || null;
      const items = slot
        ? slot.ids.map((id) => robotsState.entities[id]).filter(Boolean)
        : [];
      return {
        items,
        total: slot?.total ?? 0,
        page: slot?.page ?? 1,
        limit: slot?.limit ?? DEFAULT_ROBOT_QUERY.limit,
        totalPages: slot?.totalPages ?? 1,
        source: slot?.source ?? robotsState.lastSource,
        fetchedAt: slot?.fetchedAt ?? null,
        isCached: Boolean(slot),
        isLoading: robotsState.listStatus === 'loading' && !slot,
        isFetching: robotsState.listStatus === 'loading',
        error: robotsState.listError,
      };
    }
  );

export default robotsSlice.reducer;
