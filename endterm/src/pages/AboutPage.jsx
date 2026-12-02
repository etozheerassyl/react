import { Cpu, Database, Lock, Radio, Server, Wifi } from 'lucide-react';
import { Link } from 'react-router-dom';

export default function AboutPage() {
  return (
    <div style={{ display: 'grid', gap: '1.5rem' }}>
      <header className="page-header" style={{ marginBottom: 0 }}>
        <div>
          <span className="eyebrow">System Architecture &amp; Documentation</span>
          <h1 className="page-title">About AstraOps Command</h1>
          <p className="page-subtitle">
            AstraOps is an offline-capable Progressive Web Application engineered for managing autonomous robotic fleets, field mission lifecycles, and multi-unit sortie outcome simulations.
          </p>
        </div>
        <Link to="/items" className="btn btn-primary">
          Open Fleet Registry
        </Link>
      </header>

      <div className="breakdown-grid">
        <section className="card">
          <h2 style={{ margin: '0 0 0.6rem', fontSize: '1.1rem', display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
            <Server size={18} style={{ color: '#34d399' }} /> Three Related API Resources
          </h2>
          <ul style={{ margin: 0, paddingLeft: '1.2rem', color: 'var(--text-secondary)', fontSize: '0.88rem', display: 'grid', gap: '0.45rem' }}>
            <li>
              <strong>Primary Entity (`GET api/robots.json` &amp; `GET api/robots/:id.json`):</strong> 120 autonomous robotic units with query-parameter search, 6+ filters, 8 sort modes, configurable page size, and separate 16-field detail fetching.
            </li>
            <li>
              <strong>Secondary Entity (`api/missions.json` + CRUD Service):</strong> Full Create, Read, Update, and Delete operations on planetary &amp; deep-trench field missions with validation and persistent reload state.
            </li>
            <li>
              <strong>Third Resource (`api/dispatches.json` + Simulator Engine):</strong> Assigns 1–4 units to a mission, simulates terrain hazard &amp; payload physics, and persistently mutates both robot telemetry and mission outcomes.
            </li>
          </ul>
        </section>

        <section className="card">
          <h2 style={{ margin: '0 0 0.6rem', fontSize: '1.1rem', display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
            <Database size={18} style={{ color: '#38bdf8' }} /> Redux Toolkit &amp; Custom Hooks
          </h2>
          <ul style={{ margin: 0, paddingLeft: '1.2rem', color: 'var(--text-secondary)', fontSize: '0.88rem', display: 'grid', gap: '0.45rem' }}>
            <li>
              <strong>Global State (`src/store/` &amp; `src/features/`):</strong> Normalized `robots`, `missions`, and `profile` slices with `createAsyncThunk`, `AbortSignal` cancellation, and `createSelector` memoization.
            </li>
            <li>
              <strong>Custom Hooks (`src/hooks/`):</strong> `useDebounce`, `useAsyncQuery` (generic loading/error/data hook with stale-response prevention), `useFleetCatalog` (`useSearchParams` sync), `useMissionsManager`, and `usePersonalProfile`.
            </li>
            <li>
              <strong>Strict Layering:</strong> Zero direct browser storage calls inside UI components; all persistence routes through <code>storageService.js</code> and Cloud Firestore.
            </li>
          </ul>
        </section>

        <section className="card">
          <h2 style={{ margin: '0 0 0.6rem', fontSize: '1.1rem', display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
            <Lock size={18} style={{ color: '#fbbf24' }} /> Firebase Auth &amp; Per-UID Isolation
          </h2>
          <p style={{ margin: 0, color: 'var(--text-secondary)', fontSize: '0.88rem' }}>
            Supports Email/Password signup (enforcing 8+ characters, numeric, and special character complexity rules), Google Sign-In, persistent sessions, <code>&lt;ProtectedRoute /&gt;</code> guarding <code>/profile</code>, isolated guest preferences, and per-UID persistent watchlists, field notes, and saved dispatch logs via Cloud Firestore + UID-scoped storage.
          </p>
        </section>

        <section className="card">
          <h2 style={{ margin: '0 0 0.6rem', fontSize: '1.1rem', display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
            <Wifi size={18} style={{ color: '#c4b5fd' }} /> Installable Offline-First PWA
          </h2>
          <p style={{ margin: 0, color: 'var(--text-secondary)', fontSize: '0.88rem' }}>
            Ships a Web App Manifest with 192px/512px &amp; maskable icons and a custom Service Worker (`sw.js`) implementing versioned app-shell precaching, <strong>Network-First</strong> API data caching with offline fallback, <strong>Cache-First</strong> static asset caching, live connectivity probing, and a dedicated `/offline` diagnostics view.
          </p>
        </section>
      </div>

      <section className="card">
        <h2 style={{ margin: '0 0 0.75rem', fontSize: '1.1rem', display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
          <Radio size={18} style={{ color: '#34d399' }} /> Query Parameter Specification (`/items`)
        </h2>
        <div style={{ overflowX: 'auto' }}>
          <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: '0.84rem' }}>
            <thead>
              <tr style={{ textAlign: 'left', borderBottom: '1px solid var(--border-subtle)', color: 'var(--text-secondary)' }}>
                <th style={{ padding: '0.55rem' }}>Query Param</th>
                <th style={{ padding: '0.55rem' }}>Purpose</th>
                <th style={{ padding: '0.55rem' }}>Example</th>
              </tr>
            </thead>
            <tbody>
              {[
                ['q', 'Debounced full-text search across callsign, serial, manufacturer, sector', '?q=Vanguard'],
                ['chassis', 'Filter by robotic locomotion chassis class', '?chassis=Quadruped'],
                ['status', 'Filter by operational readiness state', '?status=Active'],
                ['sector', 'Filter by planetary/industrial theater', '?sector=Europa+Ice+Shelf'],
                ['tier', 'Filter by onboard autonomy level', '?tier=Level+5+Full-Autonomous'],
                ['power', 'Filter by primary power core chemistry', '?power=RTG+Isotope'],
                ['minBattery', 'Filter by minimum battery charge threshold', '?minBattery=75'],
                ['sort', 'Multi-field sorting (reliability, battery, payload, hours, callsign)', '?sort=payload-desc'],
                ['page & limit', 'Page index and configurable page size (8, 12, 24, 48)', '?page=2&limit=24'],
              ].map(([param, desc, example]) => (
                <tr key={param} style={{ borderBottom: '1px solid var(--border-subtle)' }}>
                  <td style={{ padding: '0.55rem', fontFamily: 'var(--font-mono)', color: '#34d399' }}>{param}</td>
                  <td style={{ padding: '0.55rem', color: 'var(--text-secondary)' }}>{desc}</td>
                  <td style={{ padding: '0.55rem', fontFamily: 'var(--font-mono)' }}>{example}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>
    </div>
  );
}
