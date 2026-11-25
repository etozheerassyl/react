import { useCallback } from "react";
import { useDispatch, useSelector } from "react-redux";
import {
  toggleWatchlistAsset,
  saveOperatorNote,
  updateOperatorPreferences,
} from "../features/watchlist/watchlistSlice.js";
import {
  selectWatchlistState,
  selectPinnedIds,
  selectPinnedCount,
  selectOperatorPreferences,
  selectPinnedWatchlistSummary,
  selectIsAssetPinned,
  selectAssetOperatorNote,
} from "../features/watchlist/watchlistSelectors.js";
import { useAuth } from "../context/AuthContext.jsx";

export function useWatchlist(targetAssetId = null) {
  const dispatch = useDispatch();
  const { user } = useAuth();
  const uid = user?.uid || "guest";

  const watchlistState = useSelector(selectWatchlistState);
  const pinnedIds = useSelector(selectPinnedIds);
  const pinnedCount = useSelector(selectPinnedCount);
  const preferences = useSelector(selectOperatorPreferences);
  const summary = useSelector(selectPinnedWatchlistSummary);

  const isPinned = useSelector((state) =>
    targetAssetId !== null && targetAssetId !== undefined
      ? selectIsAssetPinned(state, targetAssetId)
      : false
  );
  const operatorNote = useSelector((state) =>
    targetAssetId !== null && targetAssetId !== undefined
      ? selectAssetOperatorNote(state, targetAssetId)
      : null
  );

  const key =
    targetAssetId !== null && targetAssetId !== undefined
      ? String(targetAssetId)
      : null;
  const isTogglingPin = key ? Boolean(watchlistState.pinningById[key]) : false;
  const isSavingNote = key ? Boolean(watchlistState.noteSavingById[key]) : false;

  const togglePin = useCallback(
    (assetId) =>
      dispatch(toggleWatchlistAsset({ uid, assetId })).unwrap(),
    [dispatch, uid]
  );

  const saveNote = useCallback(
    (assetId, note) =>
      dispatch(saveOperatorNote({ uid, assetId, note })).unwrap(),
    [dispatch, uid]
  );

  const savePreferences = useCallback(
    (patch) =>
      dispatch(updateOperatorPreferences({ uid, patch })).unwrap(),
    [dispatch, uid]
  );

  return {
    uid,
    pinnedIds,
    pinnedCount,
    preferences,
    summary,
    isPinned,
    operatorNote,
    isTogglingPin,
    isSavingNote,
    isSavingPreferences: watchlistState.preferencesStatus === "loading",
    watchlistError: watchlistState.error,
    togglePin,
    saveNote,
    savePreferences,
  };
}
