/**
 * Primary Entity Service — Autonomous Robotic Units (120+ records).
 *
 * Responsibilities:
 * - Normalizes and serializes search, 6+ filters, sorting, page, and page size query parameters
 * - Executes asynchronous HTTP list & separate single-ID detail requests with AbortSignal
 * - Applies persistent robot telemetry mutations (from Mission Dispatch Simulator & Maintenance)
 * - Handles invalid IDs (404), offline states, and race-safe cancellation
 */
import {
  DEFAULT_ROBOT_QUERY,
  PAGE_SIZE_OPTIONS,
  SORT_OPTIONS,
} from '../models/schemas.js';
import {
  createApiError,
  delayWithSignal,
  fetchApiJson,
  recordApiTelemetry,
} from './apiClient.js';
import { storageService } from './storageService.js';

const ROBOT_PATCHES_KEY = 'robots:patches';
const VALID_SORT_VALUES = new Set(SORT_OPTIONS.map((opt) => opt.value));

function readRobotPatches() {
  return storageService.readJson(ROBOT_PATCHES_KEY, {}) || {};
}

function mergeRobotWithPatch(robot, patch) {
  if (!patch) return robot;
  const mergedHistory = Array.isArray(robot.telemetryHistory)
    ? [...(patch.addedTelemetryEvents || []), ...robot.telemetryHistory].slice(0, 10)
    : undefined;

  const { addedTelemetryEvents, ...scalarPatch } = patch;
  return {
    ...robot,
    ...scalarPatch,
    ...(mergedHistory ? { telemetryHistory: mergedHistory } : {}),
  };
}

export function normalizeRobotQuery(raw = {}) {
  const q = String(raw.q ?? DEFAULT_ROBOT_QUERY.q).trim();
  const chassis = raw.chassis && raw.chassis !== '' ? String(raw.chassis) : 'All';
  const status = raw.status && raw.status !== '' ? String(raw.status) : 'All';
  const sector = raw.sector && raw.sector !== '' ? String(raw.sector) : 'All';
  const tier = raw.tier && raw.tier !== '' ? String(raw.tier) : 'All';
  const power = raw.power && raw.power !== '' ? String(raw.power) : 'All';

  const parsedBattery = Number(raw.minBattery);
  const minBattery =
    Number.isFinite(parsedBattery) && parsedBattery >= 0 && parsedBattery <= 100
      ? Math.round(parsedBattery)
      : 0;

  const favoritesOnly =
    raw.favoritesOnly === true || raw.favoritesOnly === 'true' || raw.fav === 'true';

  const sort = VALID_SORT_VALUES.has(raw.sort)
    ? raw.sort
    : DEFAULT_ROBOT_QUERY.sort;

  const parsedLimit = Number(raw.limit);
  const limit = PAGE_SIZE_OPTIONS.includes(parsedLimit)
    ? parsedLimit
    : DEFAULT_ROBOT_QUERY.limit;

  const parsedPage = Number(raw.page);
  const page = Number.isInteger(parsedPage) && parsedPage >= 1 ? parsedPage : 1;

  return {
    q,
    chassis,
    status,
    sector,
    tier,
    power,
    minBattery,
    favoritesOnly,
    sort,
    page,
    limit,
  };
}

export function buildQueryParamsString(normalizedQuery) {
  const params = new URLSearchParams();
  if (normalizedQuery.q) params.set('q', normalizedQuery.q);
  if (normalizedQuery.chassis !== 'All') params.set('chassis', normalizedQuery.chassis);
  if (normalizedQuery.status !== 'All') params.set('status', normalizedQuery.status);
  if (normalizedQuery.sector !== 'All') params.set('sector', normalizedQuery.sector);
  if (normalizedQuery.tier !== 'All') params.set('tier', normalizedQuery.tier);
  if (normalizedQuery.power !== 'All') params.set('power', normalizedQuery.power);
  if (normalizedQuery.minBattery > 0) params.set('minBattery', String(normalizedQuery.minBattery));
  if (normalizedQuery.favoritesOnly) params.set('fav', 'true');
  params.set('sort', normalizedQuery.sort);
  params.set('page', String(normalizedQuery.page));
  params.set('limit', String(normalizedQuery.limit));
  return params.toString();
}

function sortRobots(items, sortMode) {
  const sorted = [...items];
  switch (sortMode) {
    case 'reliability-asc':
      sorted.sort((a, b) => a.reliability - b.reliability || a.id - b.id);
      break;
    case 'battery-desc':
      sorted.sort((a, b) => b.battery - a.battery || b.reliability - a.reliability);
      break;
    case 'battery-asc':
      sorted.sort((a, b) => a.battery - b.battery || a.id - b.id);
      break;
    case 'payload-desc':
      sorted.sort((a, b) => b.maxPayloadKg - a.maxPayloadKg || a.id - b.id);
      break;
    case 'payload-asc':
      sorted.sort((a, b) => a.maxPayloadKg - b.maxPayloadKg || a.id - b.id);
      break;
    case 'hours-desc':
      sorted.sort((a, b) => b.operatingHours - a.operatingHours || a.id - b.id);
      break;
    case 'callsign-asc':
      sorted.sort((a, b) => a.callsign.localeCompare(b.callsign));
      break;
    case 'reliability-desc':
    default:
      sorted.sort((a, b) => b.reliability - a.reliability || b.battery - a.battery);
      break;
  }
  return sorted;
}

/**
 * List endpoint: supports API-level search, 6+ filters, sorting, page, and page size
 * through URL query parameters.
 */
export async function fetchRobotsList(rawQuery = {}, { signal, favoriteIds = [] } = {}) {
  const query = normalizeRobotQuery(rawQuery);
  const queryString = buildQueryParamsString(query);

  // Fetch canonical catalog endpoint with query parameters over HTTP
  // Note: Service Worker normalizes api/robots.json cache key or caches per URL
  const { payload, source } = await fetchApiJson('api/robots.json', {
    queryString,
    signal,
    simulatedDelayMs: 180,
  });

  const patches = readRobotPatches();
  const favoriteSet = new Set((favoriteIds || []).map(Number));

  let records = (payload.data || []).map((robot) =>
    mergeRobotWithPatch(robot, patches[robot.id])
  );

  // Server/API-level search & 6+ filters
  if (query.q) {
    const needle = query.q.toLowerCase();
    records = records.filter(
      (r) =>
        r.callsign.toLowerCase().includes(needle) ||
        r.serialCode.toLowerCase().includes(needle) ||
        r.manufacturer.toLowerCase().includes(needle) ||
        r.chassis.toLowerCase().includes(needle) ||
        r.sector.toLowerCase().includes(needle) ||
        r.powerSource.toLowerCase().includes(needle)
    );
  }

  if (query.chassis !== 'All') {
    records = records.filter((r) => r.chassis === query.chassis);
  }
  if (query.status !== 'All') {
    records = records.filter((r) => r.status === query.status);
  }
  if (query.sector !== 'All') {
    records = records.filter((r) => r.sector === query.sector);
  }
  if (query.tier !== 'All') {
    records = records.filter((r) => r.autonomyTier === query.tier);
  }
  if (query.power !== 'All') {
    records = records.filter((r) => r.power === query.power || r.powerSource === query.power);
  }
  if (query.minBattery > 0) {
    records = records.filter((r) => r.battery >= query.minBattery);
  }
  if (query.favoritesOnly) {
    records = records.filter((r) => favoriteSet.has(r.id));
  }

  // Multi-field sorting
  const sorted = sortRobots(records, query.sort);

  // Server-equivalent pagination
  const total = sorted.length;
  const totalPages = Math.max(1, Math.ceil(total / query.limit));
  const safePage = Math.min(query.page, totalPages);
  const startIdx = (safePage - 1) * query.limit;
  const paginatedItems = sorted.slice(startIdx, startIdx + query.limit);

  return {
    data: paginatedItems,
    total,
    page: safePage,
    limit: query.limit,
    totalPages,
    query: { ...query, page: safePage },
    queryString,
    source,
    fetchedAt: Date.now(),
  };
}

/**
 * Separate single-item Details endpoint (`GET api/robots/:id.json`).
 * Returns 16+ meaningful engineering & telemetry fields.
 */
export async function fetchRobotDetailsById(rawId, { signal } = {}) {
  const numericId = Number(rawId);
  if (!Number.isInteger(numericId) || numericId <= 0) {
    await delayWithSignal(80, signal);
    throw createApiError(`Invalid robotic unit identifier '${rawId}'. Expected a positive unit ID.`, {
      status: 404,
      code: 'NOT_FOUND',
    });
  }

  const { payload, source } = await fetchApiJson(`api/robots/${numericId}.json`, {
    signal,
    simulatedDelayMs: 160,
  });

  if (!payload?.data) {
    throw createApiError(`Robotic unit #${numericId} was not found in the registry.`, {
      status: 404,
      code: 'NOT_FOUND',
    });
  }

  const patches = readRobotPatches();
  const merged = mergeRobotWithPatch(payload.data, patches[numericId]);

  return {
    data: merged,
    source,
    fetchedAt: Date.now(),
  };
}

/**
 * Loads full fleet snapshot for Dashboard KPIs and Mission Dispatch Simulator eligibility.
 */
export async function fetchFleetSnapshot({ signal } = {}) {
  const { payload, source } = await fetchApiJson('api/robots.json', {
    signal,
    simulatedDelayMs: 120,
  });
  const patches = readRobotPatches();
  const data = (payload.data || []).map((robot) =>
    mergeRobotWithPatch(robot, patches[robot.id])
  );
  return {
    data,
    total: data.length,
    source,
    fetchedAt: Date.now(),
  };
}

/**
 * Persists telemetry updates for one or more robots (used by Mission Dispatch Simulator
 * and field maintenance recharge/repair actions).
 */
export async function patchRobotsTelemetry(updatesById, { reason = 'telemetry-update' } = {}) {
  await delayWithSignal(140);
  const existingPatches = readRobotPatches();
  const nextPatches = { ...existingPatches };

  for (const [rawId, patch] of Object.entries(updatesById)) {
    const id = Number(rawId);
    const prev = nextPatches[id] || {};
    const prevEvents = prev.addedTelemetryEvents || [];
    const incomingEvents = patch.addedTelemetryEvents || [];

    nextPatches[id] = {
      ...prev,
      ...patch,
      addedTelemetryEvents: [...incomingEvents, ...prevEvents].slice(0, 8),
    };
  }

  storageService.writeJson(ROBOT_PATCHES_KEY, nextPatches);
  recordApiTelemetry({
    method: 'PATCH',
    endpoint: `api/robots/telemetry (${reason})`,
    status: 200,
    source: 'persistent-store',
    durationMs: 140,
  });

  return nextPatches;
}

/**
 * Quick field service action on Item Details page: recharges battery & recalibrates chassis.
 */
export async function serviceRobotUnit(robotId) {
  const { data: current } = await fetchRobotDetailsById(robotId);
  const timestamp = new Date().toISOString();
  const patch = {
    battery: 100,
    integrity: Math.min(100, Math.max(94, current.integrity + 12)),
    status: 'Active',
    lastCalibration: timestamp.slice(0, 10),
    addedTelemetryEvents: [
      {
        timestamp,
        battery: 100,
        integrity: Math.min(100, Math.max(94, current.integrity + 12)),
        event: 'Depot fast-charge & structural recalibration cycle completed',
      },
    ],
  };
  await patchRobotsTelemetry({ [current.id]: patch }, { reason: 'depot-maintenance' });
  return mergeRobotWithPatch(current, patch);
}

export async function resetRobotTelemetryPatches() {
  await delayWithSignal(100);
  storageService.remove(ROBOT_PATCHES_KEY);
  return true;
}
