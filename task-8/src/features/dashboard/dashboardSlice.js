import { createSlice } from "@reduxjs/toolkit";
import {
  fetchFleetCatalog,
  deleteAsset,
  resetAssetsDatabase,
} from "../assets/assetsSlice.js";
import {
  loadUserWatchlist,
  updateOperatorPreferences,
} from "../watchlist/watchlistSlice.js";

const initialState = {
  selectedCategory: "All",
  healthTierFilter: "All",
  acknowledgedAlertIds: [],
  userOverrodeScope: false,
  lastRecalculatedAt: null,
};

const dashboardSlice = createSlice({
  name: "dashboard",
  initialState,
  reducers: {
    setDashboardCategory(state, action) {
      state.selectedCategory = action.payload || "All";
      state.userOverrodeScope = true;
    },
    setDashboardHealthTierFilter(state, action) {
      state.healthTierFilter = action.payload || "All";
    },
    toggleAcknowledgeAlert(state, action) {
      const id = Number(action.payload);
      if (!Number.isInteger(id)) return;
      if (state.acknowledgedAlertIds.includes(id)) {
        state.acknowledgedAlertIds = state.acknowledgedAlertIds.filter(
          (item) => item !== id
        );
      } else {
        state.acknowledgedAlertIds.push(id);
      }
    },
    clearAcknowledgedAlerts(state) {
      state.acknowledgedAlertIds = [];
    },
    resetDashboardFilters(state) {
      state.selectedCategory = "All";
      state.healthTierFilter = "All";
      state.userOverrodeScope = true;
    },
  },
  extraReducers: (builder) => {
    builder
      .addCase(loadUserWatchlist.fulfilled, (state, action) => {
        const preferredScope =
          action.payload?.preferences?.defaultDepartmentScope || "All";
        if (!state.userOverrodeScope) {
          state.selectedCategory = preferredScope;
        }
      })
      .addCase(updateOperatorPreferences.fulfilled, (state, action) => {
        const preferredScope =
          action.payload?.preferences?.defaultDepartmentScope;
        if (preferredScope) {
          state.selectedCategory = preferredScope;
          state.userOverrodeScope = false;
        }
      })
      .addCase(fetchFleetCatalog.fulfilled, (state, action) => {
        state.lastRecalculatedAt = action.payload.fetchedAt;
      })
      .addCase(deleteAsset.fulfilled, (state, action) => {
        const deletedId = Number(action.payload);
        state.acknowledgedAlertIds = state.acknowledgedAlertIds.filter(
          (id) => id !== deletedId
        );
      })
      .addCase(resetAssetsDatabase.fulfilled, (state) => {
        state.acknowledgedAlertIds = [];
      });
  },
});

export const {
  setDashboardCategory,
  setDashboardHealthTierFilter,
  toggleAcknowledgeAlert,
  clearAcknowledgedAlerts,
  resetDashboardFilters,
} = dashboardSlice.actions;

export default dashboardSlice.reducer;
