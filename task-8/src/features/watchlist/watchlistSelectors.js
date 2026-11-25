import { createSelector } from "@reduxjs/toolkit";
import { selectAssetEntities } from "../assets/assetsSelectors.js";

export const selectWatchlistState = (state) => state.watchlist;
export const selectPinnedIds = (state) => state.watchlist.pinnedIds;
export const selectPinnedCount = (state) => state.watchlist.pinnedIds.length;
export const selectOperatorNotesById = (state) =>
  state.watchlist.operatorNotesById;
export const selectOperatorPreferences = (state) =>
  state.watchlist.preferences;

export const selectIsAssetPinned = (state, assetId) =>
  state.watchlist.pinnedIds.includes(Number(assetId));

export const selectAssetOperatorNote = (state, assetId) =>
  state.watchlist.operatorNotesById[Number(assetId)] || null;

/**
 * Memoized Selector #3: Joins personalized pinned asset IDs + operator field notes
 * against the normalized `assets.entities` dictionary and computes watchlist KPIs.
 */
export const selectPinnedWatchlistSummary = createSelector(
  [selectPinnedIds, selectOperatorNotesById, selectAssetEntities],
  (pinnedIds, notesById, entities) => {
    const items = pinnedIds
      .map((id) => {
        const entity = entities[id];
        if (!entity) return null;
        return {
          ...entity,
          operatorNote: notesById[id]?.note || "",
          noteUpdatedAt: notesById[id]?.updatedAt || null,
        };
      })
      .filter(Boolean);

    const totalPinned = pinnedIds.length;
    const criticalPinnedCount = items.filter(
      (i) => i.priority === "Critical" || i.priority === "High"
    ).length;
    const avgPinnedHealth =
      items.length > 0
        ? Math.round(
            items.reduce((sum, i) => sum + (Number(i.systemHealth) || 0), 0) /
              items.length
          )
        : 0;
    const totalPinnedBudget = items.reduce(
      (sum, i) => sum + (Number(i.budget) || 0),
      0
    );

    return {
      items,
      totalPinned,
      loadedCount: items.length,
      criticalPinnedCount,
      avgPinnedHealth,
      totalPinnedBudget,
    };
  }
);
