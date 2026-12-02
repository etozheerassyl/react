/**
 * Personalized Operator Profile Service.
 *
 * Enforces strict separation between:
 * - Guest temporary local preferences (`profile:guest` via storageService)
 * - Authenticated per-UID persistent records (`operatorProfiles/{uid}` in Cloud Firestore
 *   mirrored to `profile:user:${uid}` for resilient offline continuity and zero cross-user leakage).
 *
 * Supports viewing, adding, updating, and removing:
 * 1. Favorite / Watchlist Robotic Units (`favoriteRobotIds`)
 * 2. Personal Operator Field Notes per Robot (`notesByRobotId`)
 * 3. Saved Mission Simulation Reports (`savedDispatchIds`)
 * 4. Personal Command Preferences (`preferences`)
 * 5. Personal Activity History (`activityLog`)
 */
import { doc, getDoc, setDoc } from 'firebase/firestore';
import { db, isFirebaseConfigured } from '../config/firebase.js';
import { delayWithSignal, recordApiTelemetry } from './apiClient.js';
import { storageService } from './storageService.js';

function getLocalProfileKey(uid) {
  if (!uid || uid === 'guest') return 'profile:guest';
  return `profile:user:${uid}`;
}

function createDefaultProfile(uid = 'guest') {
  const isGuest = !uid || uid === 'guest';
  return {
    uid: isGuest ? 'guest' : uid,
    isGuest,
    favoriteRobotIds: isGuest ? [1, 4] : [1, 5, 12],
    notesByRobotId: isGuest
      ? {}
      : {
          1: {
            robotId: 1,
            title: 'Primary LiDAR Calibration Baseline',
            content: 'Verified zero-drift IMU performance on steep basalt incline.',
            priority: 'Normal',
            updatedAt: new Date().toISOString(),
          },
        },
    savedDispatchIds: [],
    preferences: {
      defaultSector: 'All',
      preferredPageSize: 12,
      telemetryDensity: 'comfortable',
    },
    activityLog: [
      {
        id: `act-init-${Date.now()}`,
        action: isGuest
          ? 'Initialized temporary guest telemetry workspace'
          : 'Authenticated operator command profile initialized',
        timestamp: new Date().toISOString(),
      },
    ],
    updatedAt: new Date().toISOString(),
  };
}

function sanitizeProfile(raw, uid = 'guest') {
  const fallback = createDefaultProfile(uid);
  if (!raw || typeof raw !== 'object') return fallback;

  return {
    uid: !uid || uid === 'guest' ? 'guest' : uid,
    isGuest: !uid || uid === 'guest',
    favoriteRobotIds: Array.isArray(raw.favoriteRobotIds)
      ? [...new Set(raw.favoriteRobotIds.map(Number).filter(Number.isInteger))]
      : fallback.favoriteRobotIds,
    notesByRobotId:
      raw.notesByRobotId && typeof raw.notesByRobotId === 'object'
        ? raw.notesByRobotId
        : {},
    savedDispatchIds: Array.isArray(raw.savedDispatchIds)
      ? [...new Set(raw.savedDispatchIds.map(String))]
      : [],
    preferences: {
      ...fallback.preferences,
      ...(raw.preferences || {}),
    },
    activityLog: Array.isArray(raw.activityLog) ? raw.activityLog.slice(0, 25) : fallback.activityLog,
    updatedAt: raw.updatedAt || fallback.updatedAt,
  };
}

async function readProfileRecord(uid = 'guest') {
  const cleanUid = !uid || uid === 'guest' ? 'guest' : uid;
  const localKey = getLocalProfileKey(cleanUid);
  const localCached = storageService.readJson(localKey, null);

  // Authenticated users attempt Cloud Firestore sync first, falling back to UID-isolated storage offline
  if (cleanUid !== 'guest' && isFirebaseConfigured && db) {
    try {
      const ref = doc(db, 'operatorProfiles', cleanUid);
      const snap = await getDoc(ref);
      if (snap.exists()) {
        const normalized = sanitizeProfile(snap.data(), cleanUid);
        storageService.writeJson(localKey, normalized);
        recordApiTelemetry({
          method: 'GET',
          endpoint: `firestore/operatorProfiles/${cleanUid.slice(0, 8)}`,
          status: 200,
          source: 'firestore',
          durationMs: 95,
        });
        return normalized;
      }
      if (localCached) {
        const normalizedLocal = sanitizeProfile(localCached, cleanUid);
        await setDoc(ref, normalizedLocal, { merge: true }).catch(() => {});
        return normalizedLocal;
      }
      const fresh = createDefaultProfile(cleanUid);
      storageService.writeJson(localKey, fresh);
      await setDoc(ref, fresh, { merge: true }).catch(() => {});
      return fresh;
    } catch {
      // Firestore offline or rules restricted — use UID-namespaced local storage safely
    }
  }

  if (localCached) {
    return sanitizeProfile(localCached, cleanUid);
  }
  const seeded = createDefaultProfile(cleanUid);
  storageService.writeJson(localKey, seeded);
  return seeded;
}

async function writeProfileRecord(uid, nextProfile, actionLabel) {
  const cleanUid = !uid || uid === 'guest' ? 'guest' : uid;
  const localKey = getLocalProfileKey(cleanUid);
  const nowIso = new Date().toISOString();

  const updatedActivity = actionLabel
    ? [
        {
          id: `act-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
          action: actionLabel,
          timestamp: nowIso,
        },
        ...(nextProfile.activityLog || []),
      ].slice(0, 25)
    : nextProfile.activityLog || [];

  const payload = {
    ...nextProfile,
    uid: cleanUid,
    isGuest: cleanUid === 'guest',
    activityLog: updatedActivity,
    updatedAt: nowIso,
  };

  storageService.writeJson(localKey, payload);

  if (cleanUid !== 'guest' && isFirebaseConfigured && db) {
    try {
      const ref = doc(db, 'operatorProfiles', cleanUid);
      await setDoc(ref, payload, { merge: true });
      recordApiTelemetry({
        method: 'PUT',
        endpoint: `firestore/operatorProfiles/${cleanUid.slice(0, 8)}`,
        status: 200,
        source: 'firestore',
        durationMs: 110,
      });
    } catch {
      // Mirrored locally under UID namespace; stays persistent across logout/login
    }
  }

  return payload;
}

export async function fetchOperatorProfile(uid = 'guest') {
  await delayWithSignal(70);
  return readProfileRecord(uid);
}

export async function toggleFavoriteRobotInProfile(uid = 'guest', robotId, robotLabel = '') {
  const numericId = Number(robotId);
  if (!Number.isInteger(numericId) || numericId <= 0) {
    throw new Error('Invalid robotic unit ID.');
  }
  await delayWithSignal(60);
  const current = await readProfileRecord(uid);
  const exists = current.favoriteRobotIds.includes(numericId);
  const favoriteRobotIds = exists
    ? current.favoriteRobotIds.filter((id) => id !== numericId)
    : [numericId, ...current.favoriteRobotIds];

  const label = robotLabel || `Unit #${numericId}`;
  return writeProfileRecord(
    uid,
    { ...current, favoriteRobotIds },
    exists ? `Removed ${label} from watchlist` : `Pinned ${label} to watchlist`
  );
}

export async function upsertRobotOperatorNote(
  uid = 'guest',
  { robotId, title = '', content = '', priority = 'Normal', robotLabel = '' }
) {
  const numericId = Number(robotId);
  if (!Number.isInteger(numericId) || numericId <= 0) {
    throw new Error('Select a valid robotic unit for the field note.');
  }
  const cleanContent = String(content).trim();
  const cleanTitle = String(title).trim() || `Field Note · Unit #${numericId}`;
  if (cleanContent.length < 3) {
    throw new Error('Field note content must be at least 3 characters.');
  }

  await delayWithSignal(80);
  const current = await readProfileRecord(uid);
  const isUpdate = Boolean(current.notesByRobotId[numericId]);
  const notesByRobotId = {
    ...current.notesByRobotId,
    [numericId]: {
      robotId: numericId,
      title: cleanTitle,
      content: cleanContent,
      priority,
      updatedAt: new Date().toISOString(),
    },
  };

  return writeProfileRecord(
    uid,
    { ...current, notesByRobotId },
    `${isUpdate ? 'Updated' : 'Added'} field note on ${robotLabel || `Unit #${numericId}`}`
  );
}

export async function removeRobotOperatorNote(uid = 'guest', robotId, robotLabel = '') {
  const numericId = Number(robotId);
  await delayWithSignal(60);
  const current = await readProfileRecord(uid);
  const nextNotes = { ...current.notesByRobotId };
  delete nextNotes[numericId];

  return writeProfileRecord(
    uid,
    { ...current, notesByRobotId: nextNotes },
    `Removed field note for ${robotLabel || `Unit #${numericId}`}`
  );
}

export async function toggleSavedDispatchInProfile(uid = 'guest', dispatchId, missionTitle = '') {
  const idStr = String(dispatchId);
  await delayWithSignal(60);
  const current = await readProfileRecord(uid);
  const exists = current.savedDispatchIds.includes(idStr);
  const savedDispatchIds = exists
    ? current.savedDispatchIds.filter((id) => id !== idStr)
    : [idStr, ...current.savedDispatchIds];

  return writeProfileRecord(
    uid,
    { ...current, savedDispatchIds },
    exists
      ? `Removed simulation ${idStr} from saved logs`
      : `Bookmarked simulation ${idStr}${missionTitle ? ` (${missionTitle})` : ''}`
  );
}

export async function saveOperatorPreferences(uid = 'guest', preferencesPatch = {}) {
  await delayWithSignal(70);
  const current = await readProfileRecord(uid);
  const preferences = {
    ...current.preferences,
    ...preferencesPatch,
  };
  return writeProfileRecord(uid, { ...current, preferences }, 'Updated operator workspace preferences');
}

export async function recordProfileActivity(uid = 'guest', actionText) {
  if (!actionText) return readProfileRecord(uid);
  const current = await readProfileRecord(uid);
  return writeProfileRecord(uid, current, actionText);
}
