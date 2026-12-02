# AstraOps — Autonomous Robotics Fleet & Mission Dispatch Command

> **React End-Term Project** · React 19 + Redux Toolkit + React Router v7 + Firebase Authentication & Cloud Firestore + Installable Offline-First Progressive Web App (PWA)

---

## 🔗 Live Deployment & Repository Links

- **Public Deployed Application (HTTPS):** [https://etozheerassyl.github.io/react/endterm/](https://etozheerassyl.github.io/react/endterm/)
- **GitHub Repository Folder:** [https://github.com/etozheerassyl/react/tree/main/endterm](https://github.com/etozheerassyl/react/tree/main/endterm)
- **Environment Template:** [`.env.example`](./.env.example)

---

## 📌 Class Project List Registration Summary (Copy-Paste Ready)

- **Project Name:** AstraOps — Autonomous Robotics Fleet & Mission Dispatch Command
- **Theme:** Planetary & Extreme-Environment Autonomous Robotics Operations
- **Description & Planned Functionality:** A multi-entity telemetry command platform managing **120 autonomous robotic units** (rovers, quadrupeds, cryo-submersibles, orbital servicers, heavy haulers, aerial drones) paired with **full CRUD Field Mission management** and a physics-backed **Mission Dispatch & Outcome Simulator** that assigns 1–4 robotic units to high-hazard missions, computes payload/autonomy/sector readiness, simulates 3-phase mission outcomes, and persistently mutates robot battery reserves, structural integrity, operating hours, deployment sectors, and mission status. Includes Firebase Authentication, protected per-UID operator profiles (watchlists, personal unit inspection notes, bookmarked simulation reports), interactive analytics dashboard, and full offline PWA caching.

---

## 🚀 Implemented Features & Grading Matrix Coverage

| Grading Category | Implementation Details |
| :--- | :--- |
| **Deployment & Routing (0.5 pt)** | Works standalone over HTTPS on Vercel (`vercel.json`) and GitHub Pages (`base: './'` + `HashRouter`); nested routes (`<RootLayout />`, `<ProtectedRoute />`); **10 lazy-loaded page chunks** via `React.lazy` & `Suspense`; dynamic `/items/:id` route; custom 404 (`NotFoundPage.jsx`). |
| **Project Architecture (0.5 pt)** | Clean modular separation across `src/pages/` (11 separate page files), `src/components/`, `src/hooks/`, `src/services/`, `src/features/`, `src/store/`, `src/models/`, and `src/styles/`. **Zero direct `localStorage` access inside UI components** (strictly isolated in `src/services/storageService.js`). |
| **API & Data Models (0.5 pt)** | **3 related API resources**: `GET api/robots.json` (120 initial records), separate `GET api/robots/:id.json` (14+ engineering & telemetry fields), `api/missions.json` (Secondary Entity CRUD), and `api/dispatches.json` (Third Resource Simulation Engine). Full loading skeletons, error retry banners, empty states, and invalid-ID 404 handling. |
| **Search & Filtering (0.5 pt)** | Debounced search (`useDebounce`, `350ms`), **6 server/API-level filters** (`chassis`, `status`, `sector`, `tier`, `power`, `minBattery` + `Watchlist Only`), **8 sort options across 5 fields**, configurable page size (`8/12/24/48`), full `useSearchParams` URL synchronization, duplicate-request prevention (`condition`), and `AbortController` + `requestId` out-of-order response protection. |
| **CRUD & Business Logic (0.5 pt)** | Full persistent Create, Read, Update, and Delete on **Field Missions** (`/missions`) with validation & feedback; **Mission Dispatch & Telemetry Simulator** connecting Robots and Missions and persistently updating both entities. |
| **Authentication & Profile (1.0 pt)** | **Firebase Authentication** (Email/Password + Google Sign-In, `browserLocalPersistence`), signup email & password complexity enforcement (**8+ chars, 1+ number, 1+ special character**, password confirmation), `<ProtectedRoute>` guarding `/profile`, temporary guest storage vs per-UID Cloud Firestore + local persistent storage for watchlists, personal robot inspection notes, bookmarked simulations, and workspace preferences. |
| **State Management & Hooks (1.0 pt)** | **Redux Toolkit** (`robots`, `missions`, `profile` slices with `createAsyncThunk` & memoized `createSelector`) + `AuthContext` & `PwaContext`. **5 meaningful custom hooks**: `useDebounce`, `useAsyncQuery`, `useFleetCatalog`, `usePersonalProfile`, `useMissionsManager`. |
| **PWA & Offline Support (0.5 pt)** | Installable `manifest.json` (`192x192`, `512x512`, `maskable` icons), hand-written Service Worker (`sw/service-worker.js` -> `dist/sw.js`) precaching app shell, **Network-First** API caching, **Cache-First** static assets, dedicated `/offline` & `offline.html` fallback, and live online/offline status badge in `Navbar`. |
| **UI/UX & Dashboard (1.0 pt)** | Responsive `320px–1440px+` Orbital Telemetry UI, **6 live calculated KPIs** and **3 interactive data breakdowns** (Chassis, Sector, Status) with scope filters and click-through navigation to filtered records. |

---

## 🛠️ Setup & Local Development Instructions

### 1. Prerequisites
- Node.js `18+` and `npm`
- A Firebase project with **Authentication** (Email/Password and optionally Google enabled) and optionally **Cloud Firestore**

### 2. Environment Variables
Copy `.env.example` to `.env.local` and populate your Firebase project credentials:

```bash
cp .env.example .env.local
```

Required environment variable names:
- `VITE_FIREBASE_API_KEY` — Firebase Web API Key
- `VITE_FIREBASE_AUTH_DOMAIN` — `<project-id>.firebaseapp.com`
- `VITE_FIREBASE_PROJECT_ID` — Firebase Project ID
- `VITE_FIREBASE_STORAGE_BUCKET` — `<project-id>.firebasestorage.app`
- `VITE_FIREBASE_MESSAGING_SENDER_ID` — Firebase Messaging Sender ID
- `VITE_FIREBASE_APP_ID` — Firebase Web App ID

### 3. Install, Develop & Build
```bash
npm install
npm run dev       # Start local Vite dev server (http://localhost:5173)
npm run build     # Build production bundle + static API JSON + dist/sw.js precache manifest
npm run preview   # Test production build locally with active Service Worker & PWA installability
```

---

## 🌐 API Documentation

The Vite plugin [`api/vite-plugin-astra-api.js`](./api/vite-plugin-astra-api.js) publishes static HTTP JSON endpoints into `dist/api/**` (and serves them in `vite dev`), paired with asynchronous service modules in [`src/services/`](./src/services/):

1. **`GET api/robots.json?<query>`** (`robotsService.fetchRobotsList`)
   - Query parameters: `q`, `chassis`, `status`, `sector`, `tier`, `power`, `minBattery`, `fav`, `sort`, `page`, `limit`
   - Returns `{ data: RobotSummary[], total, page, limit, totalPages, query, source, fetchedAt }`
2. **`GET api/robots/:id.json`** (`robotsService.fetchRobotDetailsById`)
   - Fetched **separately** from list endpoint when visiting `/items/:id`
   - Returns 16+ engineering fields including `firmwareVersion`, `coordinates`, `sensorSuite`, `actuatorMatrix`, `commsProtocol`, `lastCalibration`, and `telemetryHistory`
   - Rejects invalid or out-of-range IDs with `404 NOT_FOUND`
3. **`api/missions.json` + `missionsService`** (`fetchMissionsList`, `createMissionRecord`, `updateMissionRecord`, `deleteMissionRecord`)
   - Full asynchronous CRUD with schema validation (`validateMissionForm`) and persistent reload storage
4. **`api/dispatches.json` + `dispatchSimulatorService`** (`executeMissionDispatch`)
   - Executes multi-phase mission simulation, updating assigned robots' battery/integrity/hours/sector/status and mission outcome status

---

## ☁️ Public HTTPS Deployment (Vercel or GitHub Pages)

### Option A: Vercel (Recommended 1-Click HTTPS)
1. Push repository to GitHub.
2. In Vercel -> **Add New Project** -> select repository -> set **Root Directory** to `endterm` (if in a monorepo).
3. Add the 6 `VITE_FIREBASE_*` environment variables in Vercel Project Settings.
4. Deploy — `vercel.json` automatically serves `api/*`, `sw.js`, `manifest.json`, and SPA routes over HTTPS.
5. Add your `*.vercel.app` domain under **Firebase Console -> Authentication -> Settings -> Authorized domains**.

### Option B: GitHub Pages
Because `vite.config.js` uses `base: './'` and `HashRouter`, `dist/` can be deployed directly to any GitHub Pages subpath (e.g. `https://<username>.github.io/react/endterm/`) with full routing, API requests, Firebase Auth, and PWA Service Worker support.

---

## 🎓 Individual Defense Quick Reference (4 Points)

- **Demonstrate Caching & Cache Invalidation:** Open footer **API Telemetry** inspector -> navigate `/items` -> switch back to Page 1 within 30s (Redux `condition` skips duplicate network call) -> run a Mission Dispatch Simulation -> `invalidateRobotsCache()` marks cached list slots stale and re-fetches updated battery/wear telemetry.
- **Demonstrate Race / Stale Response Protection:** `useFleetCatalog` aborts superseded Redux thunks via `thunkPromise.abort()` (`AbortSignal`) and checks `state.latestRequestId === action.meta.requestId`; `useAsyncQuery` aborts `AbortController` in `useEffect` cleanup and checks monotonic `requestSeqRef`.
- **Demonstrate PWA & Offline Mode:** Run `npm run build && npm run preview` (or open deployed HTTPS URL) -> DevTools -> Application -> Service Workers (`sw.js` active) -> check **Offline** in Network tab -> navigate between `/items`, `/missions`, `/dashboard`, and `/offline` -> badge switches to **Offline** and data loads with `Source: Offline SW Cache`.
