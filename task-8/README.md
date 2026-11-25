# Aegis Core — Redux Toolkit Global State & Offline-First PWA (Task 8)

> React 19 + **Redux Toolkit (`@reduxjs/toolkit`, `react-redux`)** + React Router v7 + **Firebase Authentication** + **Installable Offline-First PWA** refactored onto feature-based Redux slices, `createAsyncThunk` async operations, `extraReducers` lifecycle handling, and memoized `createSelector` derived state.

---

## Live Demo & Repository

- **Deployed Application:** [https://etozheerassyl.github.io/react/task-8/](https://etozheerassyl.github.io/react/task-8/)
- **GitHub Repository:** [https://github.com/etozheerassyl/react/tree/main/task-8](https://github.com/etozheerassyl/react/tree/main/task-8)
- **Environment Template:** [.env.example](./.env.example)

---

## Redux Toolkit Architecture: Slices, Thunks & Selectors

Global application state and asynchronous operations are managed exclusively with **Redux Toolkit** (`configureStore` in [`src/store/store.js`](./src/store/store.js) and `<Provider store={store}>` in [`src/App.jsx`](./src/App.jsx)). No other state management library is installed.

### 1. Separation of Responsibilities & State Boundaries
- **Redux Store (`src/store/` & `src/features/`):** Normalized server entities, paginated list cache metadata, detail fetch metadata, personalized operator watchlist/notes/preferences, dashboard analytics filters & alert SLA acknowledgements, and simulated network telemetry logs.
- **API & Persistence Services (`src/services/`):** Pure async functions (`service.js`, `watchlistService.js`, `authService.js`, `settings.js`) with zero React or Redux imports.
- **Custom Hooks (`src/hooks/`):** `useAssets.js`, `useDashboard.js`, `useWatchlist.js`, `useNetworkLab.js`, and `useDebounce.js` encapsulate `useSelector` and `useDispatch` so UI components stay declarative.
- **`AuthContext` (`src/context/AuthContext.jsx`):** Retains Firebase Authentication session state (`onAuthStateChanged`, Email/Password login & signup, Google popup sign-in, logout, and `<ProtectedRoute>`). A lightweight `<AuthWatchlistBridge />` in `App.jsx` dispatches `loadUserWatchlist(user?.uid || "guest")` whenever identity changes.
- **Local UI & URL State:** Temporary UI state (modal visibility, form drafts, validation messages, password visibility, mobile menu drawer, debounce input buffer) stays local via `useState`. Search, filter, watchlist toggle, sorting, and pagination parameters remain in the URL (`useSearchParams`) and are never duplicated inside Redux state.

---

### 2. Feature-Based Slices (4 Slices)

| Slice | File | State Managed | Key Responsibilities |
|---|---|---|---|
| **`assets`** | [`src/features/assets/assetsSlice.js`](./src/features/assets/assetsSlice.js) | `entities`, `listCache`, `listStatusByKey`, `activeListQuery`, `detailMetaById`, `catalogMeta`, `mutation`, `cacheVersion` | Single normalized dictionary (`entities[id]`) for all asset records; paginated query cache storing ID arrays + pagination metadata; detail & catalog fetch tracking; CRUD & status transition mutations; cross-slice invalidation when watchlist pins change. |
| **`watchlist`** | [`src/features/watchlist/watchlistSlice.js`](./src/features/watchlist/watchlistSlice.js) | `ownerUid`, `pinnedIds`, `operatorNotesById`, `preferences`, `status`, `pinningById`, `noteSavingById` | Personalized per-UID pinned asset IDs (references `assets.entities` without duplicating objects), per-asset operator field notes, and saved operator preferences; listens to `deleteAsset.fulfilled` to prune deleted IDs automatically. |
| **`dashboard`** | [`src/features/dashboard/dashboardSlice.js`](./src/features/dashboard/dashboardSlice.js) | `selectedCategory`, `healthTierFilter`, `acknowledgedAlertIds`, `lastRecalculatedAt` | Interactive department scope filter, system health tier filter, and critical alert SLA acknowledgements; syncs initial scope from `watchlist` operator preferences via `extraReducers`. |
| **`networkLab`** | [`src/features/networkLab/networkLabSlice.js`](./src/features/networkLab/networkLabSlice.js) | `apiConfig`, `apiLogs`, `raceDemo` | Configurable network latency & server failure rate, real-time API request/retry/abort telemetry stream, and live `AbortSignal` race-condition simulator. |

---

### 3. Asynchronous Operations (`createAsyncThunk` & `extraReducers`)

Every thunk handles `pending`, `fulfilled`, and `rejected` transitions inside `extraReducers`:

1. **`fetchAssetsList` (`assets/fetchList` — List Fetching):**
   - Normalizes URL query parameters (`search`, `status`, `category`, `priority`, `watchlist`, `sort`, `page`, `limit`) via `normalizeListQuery`.
   - Uses `condition` to deduplicate in-flight requests and skip network calls when cached results are still fresh (`30s` TTL), avoiding unnecessary API requests.
   - Forwards `thunkAPI.signal` (`AbortSignal`) to cancel superseded requests when filters/pages change rapidly, guards against out-of-order responses using `action.meta.requestId`, and retries transient 500 errors once via `executeWithRetry`.
2. **`fetchAssetById` (`assets/fetchById` — Details Fetching):**
   - Loads full 10-field specifications for `/items/:id`, skips redundant requests when `entities[id]` + `detailMetaById[id]` are fresh, cancels superseded ID requests via `AbortSignal`, distinguishes 404/invalid IDs (`isMissing`) from network/offline errors (`isOffline`), and retries transient server errors.
3. **`fetchFleetCatalog` (`assets/fetchCatalog` — Fleet Catalog Fetching):**
   - Loads the catalog into normalized `entities` + `catalogMeta.ids` once so Home and Dashboard compute all department/health breakdowns in memory via `createSelector` without firing extra API requests per filter chip.
4. **`createAsset`, `updateAsset`, `cycleAssetStatus`, `deleteAsset`, `resetAssetsDatabase` (CRUD & Business Operations):**
   - Persist writes to the offline-safe local change-set (`service.js`), immediately update/remove records in `state.assets.entities`, mark cached query slots stale, and automatically dispatch refreshes (`refreshActiveAssetQueries`) so active lists, pagination counts, and dashboard totals stay synchronized.
5. **`loadUserWatchlist`, `toggleWatchlistAsset`, `saveOperatorNote`, `updateOperatorPreferences` (Personalized Business Operations):**
   - Load and persist per-UID pinned watchlist IDs, personal inspection notes on `/items/:id`, and default dashboard scope preferences on `/profile`.
6. **`runRaceConditionSimulation` (`networkLab/runRaceSimulation`):**
   - Executes a live slow-vs-fast `AbortController` cancellation test visible in both the Race Defense timeline and Live API Logs.

---

### 4. Reusable & Memoized Selectors (`createSelector`)

Selectors are co-located per feature and re-exported from [`src/store/selectors.js`](./src/store/selectors.js):

- **`makeSelectAssetsListByQuery`** (*memoized `createSelector`* — [`assetsSelectors.js`](./src/features/assets/assetsSelectors.js)): Resolves paginated `Asset` objects from `state.assets.entities` + `state.assets.listCache[canonicalKey]` and computes loading, fetching, staleness, and offline-error flags.
- **`makeSelectAssetDetail`** (*memoized `createSelector`* — [`assetsSelectors.js`](./src/features/assets/assetsSelectors.js)): Resolves `/items/:id` entity data, missing-ID state, freshness, and source metadata.
- **`selectCatalogAssets`** (*memoized `createSelector`* — [`assetsSelectors.js`](./src/features/assets/assetsSelectors.js)): Maps `catalogMeta.ids` against `entities` into a referentially stable catalog array.
- **`selectDashboardMetrics` & `selectGlobalFleetMetrics`** (*memoized `createSelector`* — [`dashboardSelectors.js`](./src/features/dashboard/dashboardSelectors.js)): Derives all 5 KPIs, category/status/health distributions, and enriched critical-priority assets (including pin & alert acknowledgement status) from `selectCatalogAssets` + `dashboard` filter state.
- **`selectPinnedWatchlistSummary`** (*memoized `createSelector`* — [`watchlistSelectors.js`](./src/features/watchlist/watchlistSelectors.js)): Joins `watchlist.pinnedIds` and `operatorNotesById` with `assets.entities` and calculates pinned count, critical pinned count, and average pinned health for `/profile`.
- **`selectReduxCacheSnapshot` & `selectNetworkTelemetryStats`** (*memoized `createSelector`* — [`networkLabSelectors.js`](./src/features/networkLab/networkLabSelectors.js)): Builds live Redux cache slot diagnostics and aggregated request/retry/abort counters for the Redux & Network Lab modal.
- **Additional Reusable Selectors:** `selectAssetById`, `selectIsAssetPinned`, `selectAssetOperatorNote`, `selectPinnedCount`, `selectOperatorPreferences`, `selectDashboardCategory`, `selectApiConfig`, `selectApiLogs`.

---

## Preserved Features from Previous Homeworks

1. **URL Search Parameters, Debounce, Filters, Sorting & Pagination (`/items`):**
   - `useDebounce(searchInput, 350)` syncs typed search queries to `useSearchParams` automatically (with Enter submit and instant clear), alongside Status, Category, Priority, Watchlist Only (`?watchlist=true`), 9 Sort modes, and Pagination.
2. **Firebase Authentication, Protected Routes & Personalized Features:**
   - Email/Password login (`/login`), validated signup (`/signup`), Google Sign-In popup, persistent sessions (`browserLocalPersistence`), dynamic `NavBar`, `<ProtectedRoute>` guarding `/profile`, personalized Watchlist stars, personal asset field notes, and saved default dashboard scope.
3. **Installable PWA, Service Worker Caching & Offline Support:**
   - `public/manifest.json` (`192×192`, `512×512`, and maskable icons), hand-written Service Worker (`sw/service-worker.js`) with versioned app-shell precaching, update notification prompt (`SKIP_WAITING`), Cache-First static asset caching, Network-First public API caching (`api/assets.json`, `api/assets/:id.json`), Firebase/Auth cache exclusion, dedicated `/offline` page with live network probe, and `320px+` mobile responsiveness.

---

## Project Structure

```text
task 8/
├── api/                         # Static public REST API generator (api/assets.json, api/assets/:id.json)
├── public/                      # manifest.json, icons, offline.html, SPA fallback rules
├── sw/                          # Hand-written Service Worker & build-time precache injector
├── src/
│   ├── store/
│   │   ├── store.js             # configureStore combining 4 feature reducers + API log bridge
│   │   └── selectors.js         # Central barrel re-exporting reusable & memoized selectors
│   ├── features/
│   │   ├── assets/              # assetsSlice, CRUD/list/detail thunks, assetsSelectors, retry utils
│   │   ├── watchlist/           # watchlistSlice, per-UID pin/note/pref thunks, watchlistSelectors
│   │   ├── dashboard/           # dashboardSlice & memoized selectDashboardMetrics
│   │   └── networkLab/          # networkLabSlice, race simulator thunk & cache/log selectors
│   ├── services/                # service.js, watchlistService.js, authService.js, settings.js
│   ├── hooks/                   # useAssets, useDashboard, useWatchlist, useNetworkLab, useDebounce
│   ├── context/                 # AuthContext.jsx (Firebase Authentication)
│   ├── pwa/                     # PwaContext.jsx (SW lifecycle, install prompt & connectivity probe)
│   ├── components/              # NavBar, RootLayout, ItemCard, Modals, PwaBanners, ProtectedRoute
│   ├── pages/                   # Home, Items, ItemDetail, Dashboard, Profile, Login, SignUp, Offline, About, 404
│   └── styles/                  # Dark cyber CSS + 320px mobile responsive styles
├── index.html
├── package.json
└── vite.config.js
```

---

## Local Development & Production Build

```bash
cp .env.example .env.local   # Populate VITE_FIREBASE_* keys for live Firebase Auth
npm install
npm run dev                  # Start Vite dev server
npm run build                # Build production bundle + static API + dist/sw.js precache manifest
npm run preview              # Preview production PWA locally with active Service Worker
```
