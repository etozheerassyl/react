import { WATCHLIST_STORAGE_PREFIX } from "./settings.js";

function getStorageKey(uid) {
  const normalizedUid = uid && typeof uid === "string" ? uid.trim() : "guest";
  return `${WATCHLIST_STORAGE_PREFIX}${normalizedUid || "guest"}`;
}

function defaultWatchlistPayload(uid) {
  return {
    uid: uid || "guest",
    pinnedIds: [1, 4],
    operatorNotesById: {
      1: {
        note: "Primary perimeter defense node — verify quantum lattice telemetry weekly.",
        updatedAt: Date.now(),
      },
    },
    preferences: {
      defaultDepartmentScope: "All",
      highlightCritical: true,
    },
  };
}

function readStoredWatchlist(uid) {
  const key = getStorageKey(uid);
  try {
    const raw = localStorage.getItem(key);
    if (!raw) {
      const seeded = defaultWatchlistPayload(uid);
      localStorage.setItem(key, JSON.stringify(seeded));
      return seeded;
    }
    const parsed = JSON.parse(raw);
    return {
      uid: uid || "guest",
      pinnedIds: Array.isArray(parsed?.pinnedIds)
        ? parsed.pinnedIds.map(Number).filter(Number.isInteger)
        : [],
      operatorNotesById:
        parsed?.operatorNotesById && typeof parsed.operatorNotesById === "object"
          ? parsed.operatorNotesById
          : {},
      preferences: {
        defaultDepartmentScope: parsed?.preferences?.defaultDepartmentScope || "All",
        highlightCritical:
          typeof parsed?.preferences?.highlightCritical === "boolean"
            ? parsed.preferences.highlightCritical
            : true,
      },
    };
  } catch {
    return defaultWatchlistPayload(uid);
  }
}

function writeStoredWatchlist(uid, data) {
  const key = getStorageKey(uid);
  try {
    localStorage.setItem(key, JSON.stringify(data));
  } catch (err) {
    console.warn("Unable to persist operator watchlist:", err);
  }
}

export async function getWatchlistProfile(uid = "guest") {
  await new Promise((resolve) => setTimeout(resolve, 40));
  return readStoredWatchlist(uid);
}

export async function togglePinnedAssetInStorage(uid = "guest", assetId) {
  const numericId = Number(assetId);
  if (!Number.isInteger(numericId)) {
    throw new Error("Invalid asset ID provided for watchlist operation.");
  }

  await new Promise((resolve) => setTimeout(resolve, 40));
  const current = readStoredWatchlist(uid);
  const exists = current.pinnedIds.includes(numericId);
  const nextPinnedIds = exists
    ? current.pinnedIds.filter((id) => id !== numericId)
    : [...current.pinnedIds, numericId];

  const updated = {
    ...current,
    pinnedIds: nextPinnedIds,
  };
  writeStoredWatchlist(uid, updated);

  return {
    uid: updated.uid,
    assetId: numericId,
    isPinned: !exists,
    pinnedIds: nextPinnedIds,
  };
}

export async function saveOperatorNoteInStorage(uid = "guest", assetId, noteText = "") {
  const numericId = Number(assetId);
  if (!Number.isInteger(numericId)) {
    throw new Error("Invalid asset ID for operator note.");
  }

  await new Promise((resolve) => setTimeout(resolve, 50));
  const current = readStoredWatchlist(uid);
  const trimmed = String(noteText ?? "").trim();
  const nextNotes = { ...current.operatorNotesById };

  if (!trimmed) {
    delete nextNotes[numericId];
  } else {
    nextNotes[numericId] = {
      note: trimmed,
      updatedAt: Date.now(),
    };
  }

  const updated = {
    ...current,
    operatorNotesById: nextNotes,
  };
  writeStoredWatchlist(uid, updated);

  return {
    uid: updated.uid,
    assetId: numericId,
    noteEntry: nextNotes[numericId] || null,
    operatorNotesById: nextNotes,
  };
}

export async function saveOperatorPreferencesInStorage(uid = "guest", patch = {}) {
  await new Promise((resolve) => setTimeout(resolve, 40));
  const current = readStoredWatchlist(uid);
  const nextPreferences = {
    ...current.preferences,
    ...patch,
  };
  const updated = {
    ...current,
    preferences: nextPreferences,
  };
  writeStoredWatchlist(uid, updated);
  return {
    uid: updated.uid,
    preferences: nextPreferences,
  };
}
