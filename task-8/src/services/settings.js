export const DATA_KEY = "aegis_task8_assets_db";
export const LOCAL_CHANGES_KEY = "aegis_task8_local_changes";
export const WATCHLIST_STORAGE_PREFIX = "aegis_task8_watchlist_";

export const CACHE_POLICY = {
  staleTimeMs: 30 * 1000, // 30 seconds fresh window before revalidation
  gcTimeMs: 5 * 60 * 1000, // 5 minutes cache policy window
};

export const API_CONFIG = {
  minDelay: 250,
  maxDelay: 500,
  errorChance: 0.0, // Default 0% failure for smooth UX, configurable via Redux Network Lab
};

let currentConfig = { ...API_CONFIG };

export function getApiConfig() {
  return { ...currentConfig };
}

export function setApiConfig(newConfig) {
  currentConfig = {
    ...currentConfig,
    ...newConfig,
  };
  return { ...currentConfig };
}
