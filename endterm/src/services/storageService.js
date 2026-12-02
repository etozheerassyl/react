/**
 * Sole persistence abstraction for browser storage.
 * Architectural Rule: UI components and pages NEVER access localStorage directly.
 */

const STORAGE_NAMESPACE = 'astraops:v1:';
const memoryFallback = new Map();

function buildKey(key) {
  return `${STORAGE_NAMESPACE}${key}`;
}

export const storageService = {
  readJson(key, fallbackValue = null) {
    const fullKey = buildKey(key);
    try {
      const raw = window.localStorage.getItem(fullKey);
      if (raw === null) {
        return memoryFallback.has(fullKey) ? memoryFallback.get(fullKey) : fallbackValue;
      }
      return JSON.parse(raw);
    } catch {
      return memoryFallback.has(fullKey) ? memoryFallback.get(fullKey) : fallbackValue;
    }
  },

  writeJson(key, value) {
    const fullKey = buildKey(key);
    memoryFallback.set(fullKey, value);
    try {
      window.localStorage.setItem(fullKey, JSON.stringify(value));
      return true;
    } catch {
      return false;
    }
  },

  remove(key) {
    const fullKey = buildKey(key);
    memoryFallback.delete(fullKey);
    try {
      window.localStorage.removeItem(fullKey);
    } catch {
      // Ignore storage access errors in restricted modes
    }
  },
};
