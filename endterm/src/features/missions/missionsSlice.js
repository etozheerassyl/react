/**
 * Redux Slice — Secondary Entity (Field Missions CRUD) &
 * Third Resource (Mission Dispatch & Outcome Simulator).
 */
import { createAsyncThunk, createSelector, createSlice } from '@reduxjs/toolkit';
import {
  executeMissionDispatch,
  fetchDispatchHistory,
} from '../../services/dispatchSimulatorService.js';
import {
  createMissionRecord,
  deleteMissionRecord,
  fetchMissionsList,
  resetMissionsToSeed,
  updateMissionRecord,
} from '../../services/missionsService.js';
import { recordProfileActivity } from '../../services/profileService.js';
import {
  fetchFleetSnapshotThunk,
  invalidateRobotsCache,
} from '../robots/robotsSlice.js';

export const fetchMissionsThunk = createAsyncThunk(
  'missions/fetchAll',
  async (_, thunkAPI) => {
    const [missionsRes, dispatchesRes] = await Promise.all([
      fetchMissionsList({ signal: thunkAPI.signal }),
      fetchDispatchHistory({ signal: thunkAPI.signal }),
    ]);
    return {
      missions: missionsRes.data,
      dispatches: dispatchesRes.data,
      source: missionsRes.source,
    };
  }
);

export const createMissionThunk = createAsyncThunk(
  'missions/create',
  async ({ missionInput, uid = 'guest' }) => {
    const created = await createMissionRecord(missionInput);
    await recordProfileActivity(uid, `Created field mission ${created.code}: ${created.title}`);
    return created;
  }
);

export const updateMissionThunk = createAsyncThunk(
  'missions/update',
  async ({ missionId, patch, uid = 'guest' }) => {
    const updated = await updateMissionRecord(missionId, patch);
    await recordProfileActivity(uid, `Updated mission ${updated.code} (${updated.status})`);
    return updated;
  }
);

export const deleteMissionThunk = createAsyncThunk(
  'missions/delete',
  async ({ missionId, uid = 'guest' }) => {
    const res = await deleteMissionRecord(missionId);
    await recordProfileActivity(uid, `Deleted field mission ${missionId}`);
    return res.deletedId;
  }
);

export const resetMissionsThunk = createAsyncThunk(
  'missions/resetSeed',
  async () => {
    const res = await resetMissionsToSeed();
    return res.data;
  }
);

export const runMissionDispatchThunk = createAsyncThunk(
  'missions/runDispatchSimulation',
  async ({ missionId, robotIds, strategyMode, operatorName, uid = 'guest' }, { dispatch }) => {
    const result = await executeMissionDispatch({
      missionId,
      robotIds,
      strategyMode,
      operatorName,
    });

    await recordProfileActivity(
      uid,
      `Dispatched ${robotIds.length} unit(s) on ${result.updatedMission.code} — Score ${result.dispatchRecord.outcomeScore}/100`
    );

    // Invalidate & refresh fleet snapshot so Dashboard, Items List, and Item Details reflect mutated telemetry
    dispatch(invalidateRobotsCache());
    await dispatch(fetchFleetSnapshotThunk({ force: true }));

    return result;
  }
);

const initialState = {
  items: [],
  dispatches: [],
  status: 'idle',
  error: null,
  mutationStatus: 'idle',
  mutationError: null,
  mutationSuccessMessage: null,
  simulationStatus: 'idle',
  simulationError: null,
  latestDispatchReport: null,
};

const missionsSlice = createSlice({
  name: 'missions',
  initialState,
  reducers: {
    clearMissionFeedback(state) {
      state.mutationError = null;
      state.mutationSuccessMessage = null;
      state.simulationError = null;
    },
    setLatestDispatchReport(state, action) {
      state.latestDispatchReport = action.payload;
    },
  },
  extraReducers: (builder) => {
    builder
      .addCase(fetchMissionsThunk.pending, (state) => {
        state.status = 'loading';
        state.error = null;
      })
      .addCase(fetchMissionsThunk.fulfilled, (state, action) => {
        state.status = 'succeeded';
        state.items = action.payload.missions;
        state.dispatches = action.payload.dispatches;
      })
      .addCase(fetchMissionsThunk.rejected, (state, action) => {
        if (action.meta.aborted) return;
        state.status = 'failed';
        state.error = action.error?.message || 'Failed to load field missions.';
      })
      .addCase(createMissionThunk.pending, (state) => {
        state.mutationStatus = 'loading';
        state.mutationError = null;
        state.mutationSuccessMessage = null;
      })
      .addCase(createMissionThunk.fulfilled, (state, action) => {
        state.mutationStatus = 'succeeded';
        state.items = [action.payload, ...state.items];
        state.mutationSuccessMessage = `Mission ${action.payload.code} ("${action.payload.title}") created.`;
      })
      .addCase(createMissionThunk.rejected, (state, action) => {
        state.mutationStatus = 'failed';
        state.mutationError = action.error?.message || 'Unable to create mission.';
      })
      .addCase(updateMissionThunk.pending, (state) => {
        state.mutationStatus = 'loading';
        state.mutationError = null;
        state.mutationSuccessMessage = null;
      })
      .addCase(updateMissionThunk.fulfilled, (state, action) => {
        state.mutationStatus = 'succeeded';
        const idx = state.items.findIndex((m) => m.id === action.payload.id);
        if (idx !== -1) state.items[idx] = action.payload;
        state.mutationSuccessMessage = `Mission ${action.payload.code} updated successfully.`;
      })
      .addCase(updateMissionThunk.rejected, (state, action) => {
        state.mutationStatus = 'failed';
        state.mutationError = action.error?.message || 'Unable to update mission.';
      })
      .addCase(deleteMissionThunk.pending, (state) => {
        state.mutationStatus = 'loading';
        state.mutationError = null;
        state.mutationSuccessMessage = null;
      })
      .addCase(deleteMissionThunk.fulfilled, (state, action) => {
        state.mutationStatus = 'succeeded';
        state.items = state.items.filter((m) => m.id !== action.payload);
        state.mutationSuccessMessage = `Mission ${action.payload} removed from active registry.`;
      })
      .addCase(deleteMissionThunk.rejected, (state, action) => {
        state.mutationStatus = 'failed';
        state.mutationError = action.error?.message || 'Unable to delete mission.';
      })
      .addCase(resetMissionsThunk.fulfilled, (state, action) => {
        state.items = action.payload;
        state.mutationSuccessMessage = 'Missions registry restored to initial baseline.';
      })
      .addCase(runMissionDispatchThunk.pending, (state) => {
        state.simulationStatus = 'loading';
        state.simulationError = null;
      })
      .addCase(runMissionDispatchThunk.fulfilled, (state, action) => {
        const { dispatchRecord, updatedMission } = action.payload;
        state.simulationStatus = 'succeeded';
        state.latestDispatchReport = dispatchRecord;
        state.dispatches = [dispatchRecord, ...state.dispatches];
        const idx = state.items.findIndex((m) => m.id === updatedMission.id);
        if (idx !== -1) state.items[idx] = updatedMission;
        state.mutationSuccessMessage = `Dispatch simulation ${dispatchRecord.id} completed: ${dispatchRecord.verdict} (${dispatchRecord.outcomeScore}/100).`;
      })
      .addCase(runMissionDispatchThunk.rejected, (state, action) => {
        state.simulationStatus = 'failed';
        state.simulationError =
          action.error?.message || 'Dispatch telemetry simulation could not be completed.';
      });
  },
});

export const { clearMissionFeedback, setLatestDispatchReport } = missionsSlice.actions;

export const selectMissionsState = (state) => state.missions;
export const selectAllMissions = (state) => state.missions.items;
export const selectAllDispatches = (state) => state.missions.dispatches;

export const makeSelectMissionsForRobot = () =>
  createSelector(
    [selectAllMissions, (_, robotId) => Number(robotId)],
    (missions, robotId) =>
      missions.filter((m) => Array.isArray(m.assignedRobotIds) && m.assignedRobotIds.includes(robotId))
  );

export default missionsSlice.reducer;
