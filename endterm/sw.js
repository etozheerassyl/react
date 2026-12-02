/* eslint-disable no-restricted-globals */
/**
 * ASTRAOPS — Service Worker (`sw.js`)
 *
 * Caching & Offline Architecture:
 * 1. Install: Precaches versioned application shell (`index.html`, `offline.html`, `manifest.json`,
 *    icons, and all lazy-loaded JS/CSS route bundles).
 * 2. Activate: Purges outdated `astraops-precache-*` caches and claims clients.
 * 3. Fetch Routing:
 *    - Navigations: Serves precached SPA shell for root navigations; falls back to dedicated `offline.html`.
 *    - API Endpoints (`api/*`): NETWORK-FIRST (3.5s timeout) -> falls back to cached response
 *      (including query-stripped base catalog match for `api/robots.json`) stamped with `X-Astra-Source: sw-cache`.
 *    - Static Assets (icons, images, fonts): CACHE-FIRST with LRU max-entry trimming.
 *    - Private Auth/Firestore Hosts: Never intercepted or cached.
 */

const BUILD_VERSION = '23930dd59b';
const BUILD_TIME = '2026-12-02T11:11:26.410Z';
const PRECACHE_MANIFEST = [
  "assets/AboutPage-DH-Udy4z.js",
  "assets/DashboardPage-DxVBe3rK.js",
  "assets/HomePage-CxkQzEm-.js",
  "assets/ItemDetailsPage-CDARZE6t.js",
  "assets/ItemsListPage-DlKhCuNX.js",
  "assets/LoginPage-DFfIXY4H.js",
  "assets/MissionsPage-xSmsg_TI.js",
  "assets/NotFoundPage-J2KTeyI9.js",
  "assets/ProfilePage-BqT4tYoq.js",
  "assets/RobotCard-D5hX8_gu.js",
  "assets/SignupPage-tYOiyGlj.js",
  "assets/StatusBadge-CXbFF3YW.js",
  "assets/arrow-up-right-dpPl3dCC.js",
  "assets/circle-check-HeG0fg-y.js",
  "assets/compass-KhOwqQ4M.js",
  "assets/cpu-DC4wJoZe.js",
  "assets/database-ZcMUjhVC.js",
  "assets/file-text-BzIIxa1m.js",
  "assets/firebase-auth-Dogufq0G.js",
  "assets/firebase-firestore-CF-9wV5J.js",
  "assets/index-DpEJ5hZq.css",
  "assets/index-UygOwDpT.js",
  "assets/layers-BPonr5UZ.js",
  "assets/plus-C5WXEQQG.js",
  "assets/radio-Bb2wO80O.js",
  "assets/react-vendor-CtUuFs3h.js",
  "assets/rocket-Dp5pM1sp.js",
  "assets/rotate-ccw-OticWfNj.js",
  "assets/star-E8-WNI6U.js",
  "assets/trash-2-y4BnYGzy.js",
  "assets/useMissionsManager-DpTG113i.js",
  "assets/zap-la43a_Ok.js",
  "icons/favicon.svg",
  "icons/icon-192.png",
  "icons/icon-512.png",
  "icons/maskable-192.png",
  "icons/maskable-512.png",
  "index.html",
  "manifest.json",
  "offline.html"
];

const CACHE_PREFIX = 'astraops';
const RUNTIME_VERSION = 'v1';

const CACHE_NAMES = {
  precache: `${CACHE_PREFIX}-precache-${BUILD_VERSION}`,
  api: `${CACHE_PREFIX}-api-${RUNTIME_VERSION}`,
  static: `${CACHE_PREFIX}-static-${RUNTIME_VERSION}`,
};

const POLICIES = {
  api: { maxEntries: 90, maxAgeSeconds: 7 * 24 * 60 * 60, timeoutMs: 3500 },
  static: { maxEntries: 80, maxAgeSeconds: 30 * 24 * 60 * 60 },
};

const CACHED_AT_HEADER = 'X-Astra-Cached-At';
const SOURCE_HEADER = 'X-Astra-Source';

const SCOPE_URL = new URL(self.registration.scope);
const SHELL_URL = new URL('index.html', SCOPE_URL).href;
const OFFLINE_URL = new URL('offline.html', SCOPE_URL).href;
const API_PREFIX = new URL('api/', SCOPE_URL).pathname;
const PRECACHE_URLS = new Set(PRECACHE_MANIFEST.map((p) => new URL(p, SCOPE_URL).href));

const PRIVATE_AUTH_HOSTS = [
  'identitytoolkit.googleapis.com',
  'securetoken.googleapis.com',
  'firebaseinstallations.googleapis.com',
  'firestore.googleapis.com',
  'www.googleapis.com',
  'apis.google.com',
  'accounts.google.com',
  'oauth2.googleapis.com',
];

self.addEventListener('install', (event) => {
  event.waitUntil(
    (async () => {
      const cache = await caches.open(CACHE_NAMES.precache);
      await cache.addAll(
        [...PRECACHE_URLS].map((url) => new Request(url, { cache: 'reload' }))
      );
    })()
  );
});

self.addEventListener('activate', (event) => {
  event.waitUntil(
    (async () => {
      const keep = new Set(Object.values(CACHE_NAMES));
      const keys = await caches.keys();
      await Promise.all(
        keys
          .filter((k) => k.startsWith(CACHE_PREFIX) && !keep.has(k))
          .map((k) => caches.delete(k))
      );
      await self.clients.claim();
      const clients = await self.clients.matchAll({ type: 'window' });
      clients.forEach((c) =>
        c.postMessage({ type: 'SW_ACTIVATED', version: BUILD_VERSION })
      );
    })()
  );
});

self.addEventListener('message', (event) => {
  const msgType = event.data?.type;
  if (msgType === 'SKIP_WAITING') {
    self.skipWaiting();
    return;
  }
  if (msgType === 'GET_STATUS') {
    const reply = (payload) => {
      if (event.ports?.[0]) event.ports[0].postMessage(payload);
      else event.source?.postMessage(payload);
    };
    event.waitUntil(readSwStatus().then(reply));
  }
});

async function readSwStatus() {
  const names = (await caches.keys()).filter((n) => n.startsWith(CACHE_PREFIX));
  const buckets = await Promise.all(
    names.map(async (name) => {
      const cache = await caches.open(name);
      const entries = await cache.keys();
      return { name, entries: entries.length };
    })
  );
  return {
    type: 'SW_STATUS',
    version: BUILD_VERSION,
    builtAt: BUILD_TIME,
    caches: buckets,
  };
}

self.addEventListener('fetch', (event) => {
  const { request } = event;
  if (request.method !== 'GET') return;

  const url = new URL(request.url);
  if (url.protocol !== 'http:' && url.protocol !== 'https:') return;
  if (isPrivateRequest(request, url)) return;
  if (url.searchParams.has('__probe') || url.href === new URL('version.json', SCOPE_URL).href) {
    return;
  }

  if (request.mode === 'navigate') {
    event.respondWith(handleNavigation(request, url));
    return;
  }

  if (url.href.startsWith(SCOPE_URL.href) && url.pathname.startsWith(API_PREFIX)) {
    event.respondWith(networkFirstApi(request, url));
    return;
  }

  if (PRECACHE_URLS.has(`${url.origin}${url.pathname}`)) {
    event.respondWith(precacheFirst(request));
    return;
  }

  if (isStaticAsset(request, url)) {
    event.respondWith(cacheFirstStatic(request));
  }
});

function isPrivateRequest(request, url) {
  if (request.headers.has('Authorization')) return true;
  if (request.cache === 'no-store') return true;
  if (PRIVATE_AUTH_HOSTS.includes(url.hostname)) return true;
  if (url.hostname.endsWith('.firebaseapp.com') || url.hostname.endsWith('googleusercontent.com')) {
    return true;
  }
  return false;
}

function isStaticAsset(request, url) {
  if (request.destination === 'image' || request.destination === 'font') return true;
  return /\.(png|jpe?g|gif|webp|svg|ico|woff2?|ttf)$/i.test(url.pathname);
}

async function precacheFirst(request) {
  const cache = await caches.open(CACHE_NAMES.precache);
  const cached = await cache.match(request, { ignoreSearch: true, ignoreVary: true });
  if (cached) return cached;
  return fetch(request);
}

async function handleNavigation(request, url) {
  const cleanHref = `${url.origin}${url.pathname}`;
  const bareScope = SCOPE_URL.href.endsWith('/')
    ? SCOPE_URL.href.slice(0, -1)
    : SCOPE_URL.href;
  const isSpaRoot =
    cleanHref === SCOPE_URL.href ||
    cleanHref === bareScope ||
    cleanHref === SHELL_URL;

  if (isSpaRoot) {
    const precache = await caches.open(CACHE_NAMES.precache);
    const shell = await precache.match(SHELL_URL);
    if (shell) return shell;
  }

  try {
    return await fetch(request);
  } catch {
    const precache = await caches.open(CACHE_NAMES.precache);
    if (isSpaRoot) {
      const shell = await precache.match(SHELL_URL);
      if (shell) return shell;
    }
    const offlineDoc = await precache.match(OFFLINE_URL);
    return (
      offlineDoc ||
      new Response('<h1>Offline</h1>', {
        status: 503,
        headers: { 'Content-Type': 'text/html; charset=utf-8' },
      })
    );
  }
}

async function networkFirstApi(request, url) {
  const cache = await caches.open(CACHE_NAMES.api);
  const canonicalUrl = `${url.origin}${url.pathname}`;

  const networkAttempt = fetch(new Request(request, { cache: 'no-cache' })).then(
    async (response) => {
      if (response && response.ok) {
        await storeInCache(cache, request, response.clone(), POLICIES.api.maxEntries);
        if (url.search) {
          await storeInCache(cache, canonicalUrl, response.clone(), POLICIES.api.maxEntries);
        }
      }
      return response;
    }
  );

  try {
    return await raceTimeout(networkAttempt, POLICIES.api.timeoutMs);
  } catch {
    networkAttempt.catch(() => {});
    const exactMatch = await cache.match(request, { ignoreVary: true });
    const fallbackMatch = exactMatch || (await cache.match(canonicalUrl, { ignoreSearch: true }));
    if (fallbackMatch) {
      return cloneWithSource(fallbackMatch, 'sw-cache');
    }
    return new Response(
      JSON.stringify({
        error: 'offline',
        message: 'Offline: resource has not been cached yet.',
      }),
      {
        status: 503,
        headers: {
          'Content-Type': 'application/json; charset=utf-8',
          [SOURCE_HEADER]: 'offline',
        },
      }
    );
  }
}

async function cacheFirstStatic(request) {
  const cache = await caches.open(CACHE_NAMES.static);
  const cached = await cache.match(request, { ignoreVary: true });
  if (cached) return cached;

  try {
    const response = await fetch(request);
    if (response && response.ok) {
      await storeInCache(cache, request, response.clone(), POLICIES.static.maxEntries);
    }
    return response;
  } catch {
    return Response.error();
  }
}

async function storeInCache(cache, key, response, maxEntries) {
  try {
    const headers = new Headers(response.headers);
    headers.set(CACHED_AT_HEADER, String(Date.now()));
    const stamped = new Response(await response.blob(), {
      status: response.status,
      statusText: response.statusText,
      headers,
    });
    await cache.delete(key);
    await cache.put(key, stamped);

    const keys = await cache.keys();
    if (keys.length > maxEntries) {
      await Promise.all(
        keys.slice(0, keys.length - maxEntries).map((oldKey) => cache.delete(oldKey))
      );
    }
  } catch {
    // Ignore storage quota exceptions
  }
}

async function cloneWithSource(response, sourceLabel) {
  const headers = new Headers(response.headers);
  headers.set(SOURCE_HEADER, sourceLabel);
  return new Response(await response.blob(), {
    status: response.status,
    statusText: response.statusText,
    headers,
  });
}

function raceTimeout(promise, ms) {
  return new Promise((resolve, reject) => {
    const timer = setTimeout(() => reject(new Error('timeout')), ms);
    promise.then(
      (res) => {
        clearTimeout(timer);
        resolve(res);
      },
      (err) => {
        clearTimeout(timer);
        reject(err);
      }
    );
  });
}
