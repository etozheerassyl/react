import { useCallback, useEffect, useMemo } from 'react';
import { useDispatch, useSelector } from 'react-redux';
import { useAuth } from '../context/AuthContext.jsx';
import {
  clearMissionFeedback,
  createMissionThunk,
  deleteMissionThunk,
  fetchMissionsThunk,
  resetMissionsThunk,
  runMissionDispatchThunk,
  selectAllDispatches,
  selectAllMissions,
  selectMissionsState,
  updateMissionThunk,
} from '../features/missions/missionsSlice.js';
import {
  fetchFleetSnapshotThunk,
  selectAllCatalogRobots,
} from '../features/robots/robotsSlice.js';

/**
 * Custom Hook #5 — Missions CRUD & Custom Dispatch Simulation Business-Logic Hook.
 *
 * Connects the Primary Entity (Robots), Secondary Entity (Missions CRUD),
 * and Third Resource (Mission Dispatch & Outcome Simulator), and computes
 * memoized fleet/mission statistics for Dashboard & Mission Command views.
 */
export function useMissionsManager({ autoLoad = true } = {}) {
  const dispatch = useDispatch();
  const { user } = useAuth();
  const activeUid = user?.uid || 'guest';
  const operatorName = user?.displayName || user?.email || 'Guest Flight Director';

  const missionsState = useSelector(selectMissionsState);
  const missions = useSelector(selectAllMissions);
  const dispatches = useSelector(selectAllDispatches);
  const allRobots = useSelector(selectAllCatalogRobots);
  const snapshotStatus = useSelector((state) => state.robots.snapshotStatus);

  useEffect(() => {
    if (!autoLoad) return;
    if (missionsState.status === 'idle') {
      dispatch(fetchMissionsThunk());
    }
    if (snapshotStatus === 'idle') {
      dispatch(fetchFleetSnapshotThunk());
    }
  }, [autoLoad, dispatch, missionsState.status, snapshotStatus]);

  const reloadAll = useCallback(() => {
    dispatch(fetchMissionsThunk());
    dispatch(fetchFleetSnapshotThunk({ force: true }));
  }, [dispatch]);

  const createMission = useCallback(
    (missionInput) =>
      dispatch(createMissionThunk({ missionInput, uid: activeUid })).unwrap(),
    [dispatch, activeUid]
  );

  const updateMission = useCallback(
    (missionId, patch) =>
      dispatch(updateMissionThunk({ missionId, patch, uid: activeUid })).unwrap(),
    [dispatch, activeUid]
  );

  const deleteMission = useCallback(
    (missionId) =>
      dispatch(deleteMissionThunk({ missionId, uid: activeUid })).unwrap(),
    [dispatch, activeUid]
  );

  const resetMissions = useCallback(
    () => dispatch(resetMissionsThunk()).unwrap(),
    [dispatch]
  );

  const executeSimulation = useCallback(
    ({ missionId, robotIds, strategyMode }) =>
      dispatch(
        runMissionDispatchThunk({
          missionId,
          robotIds,
          strategyMode,
          operatorName,
          uid: activeUid,
        })
      ).unwrap(),
    [dispatch, operatorName, activeUid]
  );

  const clearFeedback = useCallback(() => {
    dispatch(clearMissionFeedback());
  }, [dispatch]);

  const summaryStats = useMemo(() => {
    const completed = missions.filter((m) => m.status === 'Completed').length;
    const activeOrReady = missions.filter(
      (m) => m.status === 'Ready' || m.status === 'In Progress'
    ).length;
    const scoredMissions = missions.filter((m) => typeof m.outcomeScore === 'number');
    const avgOutcomeScore =
      scoredMissions.length > 0
        ? Math.round(
            scoredMissions.reduce((s, m) => s + m.outcomeScore, 0) / scoredMissions.length
          )
        : 0;

    return {
      totalMissions: missions.length,
      completedMissions: completed,
      activeOrReadyMissions: activeOrReady,
      totalDispatches: dispatches.length,
      avgOutcomeScore,
    };
  }, [missions, dispatches]);

  return {
    missions,
    dispatches,
    allRobots,
    loading: missionsState.status === 'loading' || snapshotStatus === 'loading',
    error: missionsState.error,
    mutationStatus: missionsState.mutationStatus,
    mutationError: missionsState.mutationError,
    mutationSuccessMessage: missionsState.mutationSuccessMessage,
    simulationStatus: missionsState.simulationStatus,
    simulationError: missionsState.simulationError,
    latestDispatchReport: missionsState.latestDispatchReport,
    summaryStats,
    reloadAll,
    createMission,
    updateMission,
    deleteMission,
    resetMissions,
    executeSimulation,
    clearFeedback,
  };
}
