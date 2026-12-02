/**
 * Secondary Entity Service — Field Missions (Full CRUD).
 *
 * Supports asynchronous Create, Read, Update, and Delete operations with
 * schema validation, Promise-based simulated latency, and persistent state
 * across page reloads via storageService.
 */
import { validateMissionForm } from '../models/schemas.js';
import {
  createApiError,
  delayWithSignal,
  fetchApiJson,
  recordApiTelemetry,
} from './apiClient.js';
import { storageService } from './storageService.js';

const MISSIONS_STORAGE_KEY = 'missions:records';

async function ensureMissionsHydrated({ signal } = {}) {
  const stored = storageService.readJson(MISSIONS_STORAGE_KEY, null);
  if (Array.isArray(stored) && stored.length > 0) {
    return { records: stored, source: 'persistent-store' };
  }

  const { payload, source } = await fetchApiJson('api/missions.json', {
    signal,
    simulatedDelayMs: 150,
  });
  const initialRecords = Array.isArray(payload?.data) ? payload.data : [];
  storageService.writeJson(MISSIONS_STORAGE_KEY, initialRecords);
  return { records: initialRecords, source };
}

export async function fetchMissionsList({ signal } = {}) {
  const started = performance.now();
  await delayWithSignal(140, signal);
  const { records, source } = await ensureMissionsHydrated({ signal });

  const sorted = [...records].sort(
    (a, b) => new Date(b.updatedAt).getTime() - new Date(a.updatedAt).getTime()
  );

  recordApiTelemetry({
    method: 'GET',
    endpoint: 'api/missions.json',
    status: 200,
    source,
    durationMs: Math.round(performance.now() - started),
  });

  return {
    data: sorted,
    total: sorted.length,
    source,
    fetchedAt: Date.now(),
  };
}

export async function fetchMissionById(missionId, { signal } = {}) {
  await delayWithSignal(110, signal);
  const { records } = await ensureMissionsHydrated({ signal });
  const found = records.find((m) => m.id === missionId);
  if (!found) {
    throw createApiError(`Mission '${missionId}' does not exist.`, {
      status: 404,
      code: 'NOT_FOUND',
    });
  }
  return found;
}

export async function createMissionRecord(input) {
  const started = performance.now();
  await delayWithSignal(220);

  const validation = validateMissionForm(input);
  if (!validation.isValid) {
    const firstMsg = Object.values(validation.errors)[0] || 'Invalid mission parameters.';
    throw createApiError(firstMsg, { status: 400, code: 'VALIDATION_ERROR' });
  }

  const { records } = await ensureMissionsHydrated();
  const maxNumeric = records.reduce((max, item) => {
    const num = Number(String(item.id).replace(/\D+/g, '')) || 100;
    return Math.max(max, num);
  }, 108);

  const nextCode = `MSN-${maxNumeric + 1}`;
  const nowIso = new Date().toISOString();

  const newMission = {
    id: nextCode,
    code: nextCode,
    title: String(input.title).trim(),
    sector: input.sector,
    objectiveType: input.objectiveType,
    hazardLevel: input.hazardLevel,
    requiredPayloadKg: Math.round(Number(input.requiredPayloadKg)),
    minAutonomyTier: input.minAutonomyTier,
    estimatedDurationHrs: Math.round(Number(input.estimatedDurationHrs)),
    priority: input.priority || 'Standard',
    status: input.status || 'Ready',
    assignedRobotIds: Array.isArray(input.assignedRobotIds)
      ? input.assignedRobotIds.map(Number).filter(Number.isInteger)
      : [],
    outcomeScore: null,
    lastOutcomeSummary: null,
    briefing: String(input.briefing).trim(),
    createdAt: nowIso,
    updatedAt: nowIso,
  };

  const nextRecords = [newMission, ...records];
  storageService.writeJson(MISSIONS_STORAGE_KEY, nextRecords);

  recordApiTelemetry({
    method: 'POST',
    endpoint: 'api/missions',
    status: 201,
    source: 'persistent-store',
    durationMs: Math.round(performance.now() - started),
  });

  return newMission;
}

export async function updateMissionRecord(missionId, patchInput) {
  const started = performance.now();
  await delayWithSignal(200);

  const { records } = await ensureMissionsHydrated();
  const idx = records.findIndex((m) => m.id === missionId);
  if (idx === -1) {
    throw createApiError(`Cannot update missing mission '${missionId}'.`, {
      status: 404,
      code: 'NOT_FOUND',
    });
  }

  const mergedCandidate = {
    ...records[idx],
    ...patchInput,
  };

  const validation = validateMissionForm(mergedCandidate);
  if (!validation.isValid) {
    const firstMsg = Object.values(validation.errors)[0] || 'Invalid mission update.';
    throw createApiError(firstMsg, { status: 400, code: 'VALIDATION_ERROR' });
  }

  const updatedMission = {
    ...mergedCandidate,
    title: String(mergedCandidate.title).trim(),
    briefing: String(mergedCandidate.briefing).trim(),
    requiredPayloadKg: Math.round(Number(mergedCandidate.requiredPayloadKg)),
    estimatedDurationHrs: Math.round(Number(mergedCandidate.estimatedDurationHrs)),
    assignedRobotIds: Array.isArray(mergedCandidate.assignedRobotIds)
      ? mergedCandidate.assignedRobotIds.map(Number).filter(Number.isInteger)
      : records[idx].assignedRobotIds,
    updatedAt: new Date().toISOString(),
  };

  const nextRecords = [...records];
  nextRecords[idx] = updatedMission;
  storageService.writeJson(MISSIONS_STORAGE_KEY, nextRecords);

  recordApiTelemetry({
    method: 'PUT',
    endpoint: `api/missions/${missionId}`,
    status: 200,
    source: 'persistent-store',
    durationMs: Math.round(performance.now() - started),
  });

  return updatedMission;
}

export async function deleteMissionRecord(missionId) {
  const started = performance.now();
  await delayWithSignal(180);

  const { records } = await ensureMissionsHydrated();
  const exists = records.some((m) => m.id === missionId);
  if (!exists) {
    throw createApiError(`Mission '${missionId}' was already deleted or does not exist.`, {
      status: 404,
      code: 'NOT_FOUND',
    });
  }

  const nextRecords = records.filter((m) => m.id !== missionId);
  storageService.writeJson(MISSIONS_STORAGE_KEY, nextRecords);

  recordApiTelemetry({
    method: 'DELETE',
    endpoint: `api/missions/${missionId}`,
    status: 200,
    source: 'persistent-store',
    durationMs: Math.round(performance.now() - started),
  });

  return { deletedId: missionId };
}

export async function resetMissionsToSeed() {
  storageService.remove(MISSIONS_STORAGE_KEY);
  return fetchMissionsList();
}
