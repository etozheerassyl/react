/**
 * Third Resource Service — Custom Business Feature:
 * Mission Dispatch & Outcome Telemetry Simulator (`api/dispatches.json`).
 *
 * Connects Primary Entity (Robots) and Secondary Entity (Field Missions):
 * 1. Validates mission readiness and squad eligibility (1–4 robotic units).
 * 2. Computes deterministic + hazard-weighted physics telemetry:
 *    payload coverage, autonomy tier alignment, sector transit cost, battery drain,
 *    and structural integrity wear across 3 mission phases.
 * 3. Persistently updates BOTH the assigned Robots' telemetry AND the Mission status/outcome,
 *    and appends an immutable Dispatch Simulation Report.
 */
import {
  createApiError,
  delayWithSignal,
  fetchApiJson,
  recordApiTelemetry,
} from './apiClient.js';
import { fetchMissionById, updateMissionRecord } from './missionsService.js';
import { fetchFleetSnapshot, patchRobotsTelemetry } from './robotsService.js';
import { storageService } from './storageService.js';

const DISPATCHES_STORAGE_KEY = 'dispatches:records';

const AUTONOMY_RANK = {
  'Level 3 Supervised': 3,
  'Level 4 Tactical': 4,
  'Level 5 Full-Autonomous': 5,
};

const HAZARD_FACTOR = {
  Low: { drainBase: 12, wearBase: 2, difficultyPenalty: 4 },
  Moderate: { drainBase: 19, wearBase: 4, difficultyPenalty: 10 },
  High: { drainBase: 27, wearBase: 7, difficultyPenalty: 17 },
  Extreme: { drainBase: 35, wearBase: 11, difficultyPenalty: 25 },
};

async function ensureDispatchesHydrated({ signal } = {}) {
  const stored = storageService.readJson(DISPATCHES_STORAGE_KEY, null);
  if (Array.isArray(stored) && stored.length > 0) {
    return { records: stored, source: 'persistent-store' };
  }
  const { payload, source } = await fetchApiJson('api/dispatches.json', {
    signal,
    simulatedDelayMs: 120,
  });
  const seeded = Array.isArray(payload?.data) ? payload.data : [];
  storageService.writeJson(DISPATCHES_STORAGE_KEY, seeded);
  return { records: seeded, source };
}

export async function fetchDispatchHistory({ signal } = {}) {
  const { records, source } = await ensureDispatchesHydrated({ signal });
  return {
    data: [...records].sort(
      (a, b) => new Date(b.executedAt).getTime() - new Date(a.executedAt).getTime()
    ),
    source,
  };
}

/**
 * Pure preview calculator used by the UI to show live readiness & projected probability
 * before committing a dispatch simulation.
 */
export function calculateDispatchProjection(mission, selectedRobots = [], strategyMode = 'Balanced') {
  if (!mission || selectedRobots.length === 0) {
    return {
      isReady: false,
      reason: 'Select a mission and between 1 and 4 robotic units.',
      totalPayloadKg: 0,
      payloadRatio: 0,
      projectedProbability: 0,
      estimatedBatteryDrain: 0,
    };
  }

  if (selectedRobots.length > 4) {
    return {
      isReady: false,
      reason: 'Maximum squad size is 4 robotic units per mission sortie.',
      totalPayloadKg: 0,
      payloadRatio: 0,
      projectedProbability: 0,
      estimatedBatteryDrain: 0,
    };
  }

  const lowBatteryUnit = selectedRobots.find((r) => r.battery < 25);
  if (lowBatteryUnit) {
    return {
      isReady: false,
      reason: `${lowBatteryUnit.callsign} has critical battery (${lowBatteryUnit.battery}%). Minimum 25% required.`,
      totalPayloadKg: 0,
      payloadRatio: 0,
      projectedProbability: 0,
      estimatedBatteryDrain: 0,
    };
  }

  const maintenanceUnit = selectedRobots.find((r) => r.status === 'Maintenance');
  if (maintenanceUnit) {
    return {
      isReady: false,
      reason: `${maintenanceUnit.callsign} is currently offline in Maintenance.`,
      totalPayloadKg: 0,
      payloadRatio: 0,
      projectedProbability: 0,
      estimatedBatteryDrain: 0,
    };
  }

  const totalPayloadKg = selectedRobots.reduce((sum, r) => sum + r.maxPayloadKg, 0);
  const payloadRatio = totalPayloadKg / Math.max(1, mission.requiredPayloadKg);
  const avgReliability =
    selectedRobots.reduce((sum, r) => sum + r.reliability, 0) / selectedRobots.length;
  const avgBattery =
    selectedRobots.reduce((sum, r) => sum + r.battery, 0) / selectedRobots.length;

  const requiredRank = AUTONOMY_RANK[mission.minAutonomyTier] || 3;
  const autonomyAlignedCount = selectedRobots.filter(
    (r) => (AUTONOMY_RANK[r.autonomyTier] || 3) >= requiredRank
  ).length;
  const autonomyRatio = autonomyAlignedCount / selectedRobots.length;

  const sameSectorCount = selectedRobots.filter((r) => r.sector === mission.sector).length;
  const sectorBonus = (sameSectorCount / selectedRobots.length) * 7;

  const hazard = HAZARD_FACTOR[mission.hazardLevel] || HAZARD_FACTOR.Moderate;
  const strategyMod =
    strategyMode === 'Conservative'
      ? { probBonus: 6, drainMult: 0.85 }
      : strategyMode === 'Overclock'
      ? { probBonus: 4, drainMult: 1.22 }
      : { probBonus: 2, drainMult: 1.0 };

  const payloadScore = Math.min(22, payloadRatio * 16);
  const autonomyScore = autonomyRatio * 14;
  const batteryScore = (avgBattery / 100) * 12;

  const rawProbability =
    avgReliability * 0.58 +
    payloadScore +
    autonomyScore +
    batteryScore +
    sectorBonus +
    strategyMod.probBonus -
    hazard.difficultyPenalty;

  const projectedProbability = Math.max(18, Math.min(99, Math.round(rawProbability)));
  const durationFactor = Math.min(1.6, Math.max(0.7, mission.estimatedDurationHrs / 12));
  const estimatedBatteryDrain = Math.round(hazard.drainBase * durationFactor * strategyMod.drainMult);

  return {
    isReady: true,
    reason:
      payloadRatio < 1
        ? `Warning: Squad payload (${totalPayloadKg} kg) is below target (${mission.requiredPayloadKg} kg); mission can launch with reduced margin.`
        : 'All pre-flight telemetry checks nominal.',
    totalPayloadKg,
    payloadRatio: Number(payloadRatio.toFixed(2)),
    projectedProbability,
    estimatedBatteryDrain,
    sameSectorCount,
    autonomyAlignedCount,
  };
}

/**
 * Executes the live Mission Dispatch & Outcome Simulation, mutating both entities.
 */
export async function executeMissionDispatch({
  missionId,
  robotIds = [],
  strategyMode = 'Balanced',
  operatorName = 'Command Operator',
}) {
  const startedAt = performance.now();
  await delayWithSignal(340);

  const uniqueRobotIds = [...new Set(robotIds.map(Number).filter(Number.isInteger))];
  const mission = await fetchMissionById(missionId);
  const { data: allRobots } = await fetchFleetSnapshot();

  const selectedRobots = uniqueRobotIds
    .map((id) => allRobots.find((r) => r.id === id))
    .filter(Boolean);

  const projection = calculateDispatchProjection(mission, selectedRobots, strategyMode);
  if (!projection.isReady) {
    throw createApiError(projection.reason, {
      status: 400,
      code: 'DISPATCH_REJECTED',
    });
  }

  const hazard = HAZARD_FACTOR[mission.hazardLevel] || HAZARD_FACTOR.Moderate;
  // Deterministic tactical variance derived from current timestamp + squad IDs
  const tacticalVariance = ((Date.now() + uniqueRobotIds.reduce((s, id) => s + id, 0)) % 9) - 3;
  const outcomeScore = Math.max(
    24,
    Math.min(100, projection.projectedProbability + tacticalVariance)
  );

  let verdict = 'Nominal Success';
  let nextMissionStatus = 'Completed';
  if (outcomeScore < 55) {
    verdict = 'Containment Abort — High Environmental Stress';
    nextMissionStatus = 'Aborted';
  } else if (outcomeScore < 76) {
    verdict = 'Partial Objectives Achieved — Follow-up Needed';
    nextMissionStatus = 'In Progress';
  }

  const nowIso = new Date().toISOString();
  const robotPatches = {};
  let totalDrain = 0;
  let totalWear = 0;

  selectedRobots.forEach((robot, idx) => {
    const inTargetSector = robot.sector === mission.sector;
    const transitDrain = inTargetSector ? 0 : 6;
    const unitDrain = Math.min(
      robot.battery - 5,
      Math.max(8, projection.estimatedBatteryDrain + transitDrain + (idx % 3) * 2)
    );
    const unitWear = Math.max(
      1,
      hazard.wearBase + (strategyMode === 'Overclock' ? 3 : 0) - (robot.autonomyTier === 'Level 5 Full-Autonomous' ? 2 : 0)
    );

    const nextBattery = Math.max(5, robot.battery - unitDrain);
    const nextIntegrity = Math.max(40, robot.integrity - unitWear);

    let nextRobotStatus = 'Active';
    if (nextBattery < 28) nextRobotStatus = 'Charging';
    else if (nextIntegrity < 65) nextRobotStatus = 'Maintenance';
    else if (nextMissionStatus === 'In Progress') nextRobotStatus = 'Dispatched';

    totalDrain += unitDrain;
    totalWear += unitWear;

    robotPatches[robot.id] = {
      battery: nextBattery,
      integrity: nextIntegrity,
      sector: mission.sector,
      status: nextRobotStatus,
      operatingHours: robot.operatingHours + mission.estimatedDurationHrs,
      completedMissions:
        nextMissionStatus === 'Completed' ? robot.completedMissions + 1 : robot.completedMissions,
      lastMissionId: mission.id,
      addedTelemetryEvents: [
        {
          timestamp: nowIso,
          battery: nextBattery,
          integrity: nextIntegrity,
          event: `Sortie ${mission.code} (${mission.title}) — ${verdict} [Score ${outcomeScore}/100]`,
        },
      ],
    };
  });

  const avgBatteryDrain = Math.round(totalDrain / selectedRobots.length);
  const avgIntegrityWear = Math.round(totalWear / selectedRobots.length);

  const phases = [
    `Phase 1 · Sector Insertion (${mission.sector}): ${selectedRobots.length} unit(s) established mesh link; payload ${projection.totalPayloadKg}/${mission.requiredPayloadKg} kg (${Math.round(projection.payloadRatio * 100)}%).`,
    `Phase 2 · ${mission.objectiveType} (${mission.hazardLevel} Hazard, ${strategyMode} profile): Autonomous execution scored ${outcomeScore}/100 against ${mission.minAutonomyTier} threshold.`,
    `Phase 3 · Post-Sortie Telemetry: Mean battery delta -${avgBatteryDrain}%, chassis wear -${avgIntegrityWear}%; ${verdict}.`,
  ];

  // 1. Update Primary Entity (Robots)
  await patchRobotsTelemetry(robotPatches, { reason: `dispatch:${mission.code}` });

  // 2. Update Secondary Entity (Mission)
  const updatedMission = await updateMissionRecord(mission.id, {
    assignedRobotIds: uniqueRobotIds,
    status: nextMissionStatus,
    outcomeScore,
    lastOutcomeSummary: `${verdict} (${outcomeScore}/100) with ${selectedRobots
      .map((r) => r.serialCode)
      .join(', ')}`,
  });

  // 3. Persist Third Resource (Dispatch Simulation Record)
  const { records: existingDispatches } = await ensureDispatchesHydrated();
  const dispatchRecord = {
    id: `SIM-${Date.now().toString().slice(-5)}`,
    missionId: mission.id,
    missionTitle: mission.title,
    sector: mission.sector,
    hazardLevel: mission.hazardLevel,
    strategyMode,
    robotIds: uniqueRobotIds,
    robotCallsigns: selectedRobots.map((r) => `${r.callsign} (${r.serialCode})`),
    successProbability: projection.projectedProbability,
    outcomeScore,
    verdict,
    totalPayloadKg: projection.totalPayloadKg,
    requiredPayloadKg: mission.requiredPayloadKg,
    avgBatteryDrain,
    avgIntegrityWear,
    executedBy: operatorName,
    executedAt: nowIso,
    phases,
  };

  const nextDispatches = [dispatchRecord, ...existingDispatches].slice(0, 50);
  storageService.writeJson(DISPATCHES_STORAGE_KEY, nextDispatches);

  recordApiTelemetry({
    method: 'POST',
    endpoint: `api/dispatches/simulate (${mission.code})`,
    status: 201,
    source: 'simulator-engine',
    durationMs: Math.round(performance.now() - startedAt),
  });

  return {
    dispatchRecord,
    updatedMission,
    updatedRobotIds: uniqueRobotIds,
  };
}
