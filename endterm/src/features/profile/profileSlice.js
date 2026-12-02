/**
 * Redux Slice — Personalized Operator Profile & Workspace Preferences (`profile`).
 * Synchronizes user-specific persistent records (authenticated UID via Firestore/local)
 * and isolated temporary guest preferences (`guest`).
 */
import { createAsyncThunk, createSelector, createSlice } from '@reduxjs/toolkit';
import {
  fetchOperatorProfile,
  removeRobotOperatorNote,
  saveOperatorPreferences,
  toggleFavoriteRobotInProfile,
  toggleSavedDispatchInProfile,
  upsertRobotOperatorNote,
} from '../../services/profileService.js';
import { invalidateRobotsCache } from '../robots/robotsSlice.js';

export const loadProfileThunk = createAsyncThunk(
  'profile/load',
  async (uid = 'guest') => {
    return fetchOperatorProfile(uid);
  }
);

export const toggleFavoriteRobotThunk = createAsyncThunk(
  'profile/toggleFavoriteRobot',
  async ({ uid = 'guest', robotId, robotLabel }, { dispatch }) => {
    const updated = await toggleFavoriteRobotInProfile(uid, robotId, robotLabel);
    dispatch(invalidateRobotsCache());
    return updated;
  }
);

export const saveOperatorNoteThunk = createAsyncThunk(
  'profile/saveNote',
  async ({ uid = 'guest', robotId, title, content, priority, robotLabel }) => {
    return upsertRobotOperatorNote(uid, { robotId, title, content, priority, robotLabel });
  }
);

export const deleteOperatorNoteThunk = createAsyncThunk(
  'profile/deleteNote',
  async ({ uid = 'guest', robotId, robotLabel }) => {
    return removeRobotOperatorNote(uid, robotId, robotLabel);
  }
);

export const toggleSavedDispatchThunk = createAsyncThunk(
  'profile/toggleSavedDispatch',
  async ({ uid = 'guest', dispatchId, missionTitle }) => {
    return toggleSavedDispatchInProfile(uid, dispatchId, missionTitle);
  }
);

export const updatePreferencesThunk = createAsyncThunk(
  'profile/updatePreferences',
  async ({ uid = 'guest', patch }) => {
    return saveOperatorPreferences(uid, patch);
  }
);

const initialState = {
  data: {
    uid: 'guest',
    isGuest: true,
    favoriteRobotIds: [],
    notesByRobotId: {},
    savedDispatchIds: [],
    preferences: {
      defaultSector: 'All',
      preferredPageSize: 12,
      telemetryDensity: 'comfortable',
    },
    activityLog: [],
    updatedAt: null,
  },
  status: 'idle',
  savingStatus: 'idle',
  error: null,
  feedbackMessage: null,
};

const profileSlice = createSlice({
  name: 'profile',
  initialState,
  reducers: {
    clearProfileFeedback(state) {
      state.error = null;
      state.feedbackMessage = null;
    },
  },
  extraReducers: (builder) => {
    builder
      .addCase(loadProfileThunk.pending, (state) => {
        state.status = 'loading';
        state.error = null;
      })
      .addCase(loadProfileThunk.fulfilled, (state, action) => {
        state.status = 'succeeded';
        state.data = action.payload;
      })
      .addCase(loadProfileThunk.rejected, (state, action) => {
        state.status = 'failed';
        state.error = action.error?.message || 'Unable to load operator profile.';
      })
      .addCase(toggleFavoriteRobotThunk.fulfilled, (state, action) => {
        state.data = action.payload;
      })
      .addCase(saveOperatorNoteThunk.pending, (state) => {
        state.savingStatus = 'loading';
        state.error = null;
      })
      .addCase(saveOperatorNoteThunk.fulfilled, (state, action) => {
        state.savingStatus = 'succeeded';
        state.data = action.payload;
        state.feedbackMessage = 'Operator field note saved.';
      })
      .addCase(saveOperatorNoteThunk.rejected, (state, action) => {
        state.savingStatus = 'failed';
        state.error = action.error?.message || 'Could not save field note.';
      })
      .addCase(deleteOperatorNoteThunk.fulfilled, (state, action) => {
        state.data = action.payload;
        state.feedbackMessage = 'Operator field note removed.';
      })
      .addCase(toggleSavedDispatchThunk.fulfilled, (state, action) => {
        state.data = action.payload;
      })
      .addCase(updatePreferencesThunk.fulfilled, (state, action) => {
        state.data = action.payload;
        state.feedbackMessage = 'Workspace preferences saved.';
      });
  },
});

export const { clearProfileFeedback } = profileSlice.actions;

export const selectProfileData = (state) => state.profile.data;
export const selectFavoriteRobotIds = (state) => state.profile.data.favoriteRobotIds;

export const selectFavoriteRobotsDetailed = createSelector(
  [selectFavoriteRobotIds, (state) => state.robots.entities],
  (favIds, entities) => favIds.map((id) => entities[id]).filter(Boolean)
);

export const selectOperatorNotesList = createSelector(
  [(state) => state.profile.data.notesByRobotId, (state) => state.robots.entities],
  (notesMap, entities) =>
    Object.values(notesMap || {})
      .map((note) => ({
        ...note,
        robot: entities[note.robotId] || null,
      }))
      .sort((a, b) => new Date(b.updatedAt).getTime() - new Date(a.updatedAt).getTime())
);

export const selectSavedDispatchesDetailed = createSelector(
  [(state) => state.profile.data.savedDispatchIds, (state) => state.missions.dispatches],
  (savedIds, dispatches) =>
    savedIds
      .map((id) => dispatches.find((d) => d.id === id))
      .filter(Boolean)
);

export default profileSlice.reducer;
