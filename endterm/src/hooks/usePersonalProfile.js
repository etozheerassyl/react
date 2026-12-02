import { useCallback, useMemo } from 'react';
import { useDispatch, useSelector } from 'react-redux';
import { useAuth } from '../context/AuthContext.jsx';
import {
  clearProfileFeedback,
  deleteOperatorNoteThunk,
  saveOperatorNoteThunk,
  selectFavoriteRobotIds,
  selectFavoriteRobotsDetailed,
  selectOperatorNotesList,
  selectProfileData,
  selectSavedDispatchesDetailed,
  toggleFavoriteRobotThunk,
  toggleSavedDispatchThunk,
  updatePreferencesThunk,
} from '../features/profile/profileSlice.js';

/**
 * Custom Hook #4 — Personalized Operator Profile & Favorites Business Logic Hook.
 *
 * Encapsulates user-scoped persistence (authenticated Firebase UID vs temporary guest)
 * for favorite robots, personal operator field notes, saved dispatch reports, and preferences.
 */
export function usePersonalProfile() {
  const dispatch = useDispatch();
  const { user, isAuthenticated } = useAuth();
  const activeUid = user?.uid || 'guest';

  const profile = useSelector(selectProfileData);
  const favoriteIds = useSelector(selectFavoriteRobotIds);
  const favoriteRobots = useSelector(selectFavoriteRobotsDetailed);
  const operatorNotes = useSelector(selectOperatorNotesList);
  const savedDispatches = useSelector(selectSavedDispatchesDetailed);
  const profileStatus = useSelector((state) => state.profile.status);
  const savingStatus = useSelector((state) => state.profile.savingStatus);
  const profileError = useSelector((state) => state.profile.error);
  const feedbackMessage = useSelector((state) => state.profile.feedbackMessage);

  const favoriteSet = useMemo(() => new Set(favoriteIds), [favoriteIds]);
  const savedDispatchSet = useMemo(
    () => new Set(profile.savedDispatchIds || []),
    [profile.savedDispatchIds]
  );

  const isRobotFavorite = useCallback(
    (robotId) => favoriteSet.has(Number(robotId)),
    [favoriteSet]
  );

  const isDispatchSaved = useCallback(
    (dispatchId) => savedDispatchSet.has(String(dispatchId)),
    [savedDispatchSet]
  );

  const getNoteForRobot = useCallback(
    (robotId) => profile.notesByRobotId?.[Number(robotId)] || null,
    [profile.notesByRobotId]
  );

  const toggleFavoriteRobot = useCallback(
    (robotId, robotLabel = '') =>
      dispatch(toggleFavoriteRobotThunk({ uid: activeUid, robotId, robotLabel })),
    [dispatch, activeUid]
  );

  const saveOperatorNote = useCallback(
    ({ robotId, title, content, priority = 'Normal', robotLabel = '' }) =>
      dispatch(
        saveOperatorNoteThunk({
          uid: activeUid,
          robotId,
          title,
          content,
          priority,
          robotLabel,
        })
      ).unwrap(),
    [dispatch, activeUid]
  );

  const deleteOperatorNote = useCallback(
    (robotId, robotLabel = '') =>
      dispatch(deleteOperatorNoteThunk({ uid: activeUid, robotId, robotLabel })).unwrap(),
    [dispatch, activeUid]
  );

  const toggleSavedDispatch = useCallback(
    (dispatchId, missionTitle = '') =>
      dispatch(toggleSavedDispatchThunk({ uid: activeUid, dispatchId, missionTitle })),
    [dispatch, activeUid]
  );

  const updatePreferences = useCallback(
    (patch) => dispatch(updatePreferencesThunk({ uid: activeUid, patch })).unwrap(),
    [dispatch, activeUid]
  );

  const dismissProfileFeedback = useCallback(
    () => dispatch(clearProfileFeedback()),
    [dispatch]
  );

  return {
    activeUid,
    isAuthenticated,
    user,
    profile,
    favoriteIds,
    favoriteRobots,
    operatorNotes,
    savedDispatches,
    profileStatus,
    savingStatus,
    profileError,
    feedbackMessage,
    isRobotFavorite,
    isDispatchSaved,
    getNoteForRobot,
    toggleFavoriteRobot,
    saveOperatorNote,
    deleteOperatorNote,
    toggleSavedDispatch,
    updatePreferences,
    dismissProfileFeedback,
  };
}
