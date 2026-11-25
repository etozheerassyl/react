import { createSlice, createAsyncThunk } from "@reduxjs/toolkit";
import {
  getWatchlistProfile,
  togglePinnedAssetInStorage,
  saveOperatorNoteInStorage,
  saveOperatorPreferencesInStorage,
} from "../../services/watchlistService.js";
import { deleteAsset } from "../assets/assetsSlice.js";

/* -------------------------------------------------------------------------- */
/* Async Thunks (Personalized Operator Watchlist & Directives)                */
/* -------------------------------------------------------------------------- */

export const loadUserWatchlist = createAsyncThunk(
  "watchlist/load",
  async (uid = "guest", thunkAPI) => {
    try {
      return await getWatchlistProfile(uid || "guest");
    } catch (error) {
      return thunkAPI.rejectWithValue(
        error?.message || "Failed to load personalized watchlist."
      );
    }
  }
);

export const toggleWatchlistAsset = createAsyncThunk(
  "watchlist/toggleAsset",
  async ({ uid, assetId }, thunkAPI) => {
    const resolvedUid = uid || thunkAPI.getState()?.watchlist?.ownerUid || "guest";
    try {
      return await togglePinnedAssetInStorage(resolvedUid, assetId);
    } catch (error) {
      return thunkAPI.rejectWithValue(
        error?.message || "Failed to update watchlist."
      );
    }
  }
);

export const saveOperatorNote = createAsyncThunk(
  "watchlist/saveNote",
  async ({ uid, assetId, note }, thunkAPI) => {
    const resolvedUid = uid || thunkAPI.getState()?.watchlist?.ownerUid || "guest";
    try {
      return await saveOperatorNoteInStorage(resolvedUid, assetId, note);
    } catch (error) {
      return thunkAPI.rejectWithValue(
        error?.message || "Failed to save operator field note."
      );
    }
  }
);

export const updateOperatorPreferences = createAsyncThunk(
  "watchlist/updatePreferences",
  async ({ uid, patch }, thunkAPI) => {
    const resolvedUid = uid || thunkAPI.getState()?.watchlist?.ownerUid || "guest";
    try {
      return await saveOperatorPreferencesInStorage(resolvedUid, patch);
    } catch (error) {
      return thunkAPI.rejectWithValue(
        error?.message || "Failed to save operator preferences."
      );
    }
  }
);

/* -------------------------------------------------------------------------- */
/* Slice Definition                                                           */
/* -------------------------------------------------------------------------- */

const initialState = {
  ownerUid: "guest",
  pinnedIds: [],
  operatorNotesById: {},
  preferences: {
    defaultDepartmentScope: "All",
    highlightCritical: true,
  },
  status: "idle",
  pinningById: {},
  noteSavingById: {},
  preferencesStatus: "idle",
  error: null,
};

const watchlistSlice = createSlice({
  name: "watchlist",
  initialState,
  reducers: {
    clearWatchlistError(state) {
      state.error = null;
    },
  },
  extraReducers: (builder) => {
    builder
      /* ---------------- loadUserWatchlist ---------------- */
      .addCase(loadUserWatchlist.pending, (state, action) => {
        state.status = "loading";
        state.ownerUid = action.meta.arg || "guest";
        state.error = null;
      })
      .addCase(loadUserWatchlist.fulfilled, (state, action) => {
        state.status = "succeeded";
        state.ownerUid = action.payload.uid || "guest";
        state.pinnedIds = action.payload.pinnedIds || [];
        state.operatorNotesById = action.payload.operatorNotesById || {};
        state.preferences = {
          ...state.preferences,
          ...(action.payload.preferences || {}),
        };
      })
      .addCase(loadUserWatchlist.rejected, (state, action) => {
        state.status = "failed";
        state.error = action.payload || "Unable to load watchlist.";
      })

      /* ---------------- toggleWatchlistAsset ---------------- */
      .addCase(toggleWatchlistAsset.pending, (state, action) => {
        const key = String(action.meta.arg?.assetId);
        state.pinningById[key] = true;
        state.error = null;
      })
      .addCase(toggleWatchlistAsset.fulfilled, (state, action) => {
        const key = String(action.payload.assetId);
        delete state.pinningById[key];
        state.pinnedIds = action.payload.pinnedIds;
      })
      .addCase(toggleWatchlistAsset.rejected, (state, action) => {
        const key = String(action.meta.arg?.assetId);
        delete state.pinningById[key];
        state.error = action.payload || "Failed to update pinned asset.";
      })

      /* ---------------- saveOperatorNote ---------------- */
      .addCase(saveOperatorNote.pending, (state, action) => {
        const key = String(action.meta.arg?.assetId);
        state.noteSavingById[key] = true;
        state.error = null;
      })
      .addCase(saveOperatorNote.fulfilled, (state, action) => {
        const key = String(action.payload.assetId);
        delete state.noteSavingById[key];
        state.operatorNotesById = action.payload.operatorNotesById;
      })
      .addCase(saveOperatorNote.rejected, (state, action) => {
        const key = String(action.meta.arg?.assetId);
        delete state.noteSavingById[key];
        state.error = action.payload || "Failed to save operator note.";
      })

      /* ---------------- updateOperatorPreferences ---------------- */
      .addCase(updateOperatorPreferences.pending, (state) => {
        state.preferencesStatus = "loading";
        state.error = null;
      })
      .addCase(updateOperatorPreferences.fulfilled, (state, action) => {
        state.preferencesStatus = "succeeded";
        state.preferences = action.payload.preferences;
      })
      .addCase(updateOperatorPreferences.rejected, (state, action) => {
        state.preferencesStatus = "failed";
        state.error = action.payload || "Failed to update preferences.";
      })

      /* -------- Cross-slice cleanup when an asset is deleted -------- */
      .addCase(deleteAsset.fulfilled, (state, action) => {
        const deletedId = Number(action.payload);
        state.pinnedIds = state.pinnedIds.filter((id) => id !== deletedId);
        delete state.operatorNotesById[deletedId];
      });
  },
});

export const { clearWatchlistError } = watchlistSlice.actions;
export default watchlistSlice.reducer;
