import { Link } from "react-router-dom";
import {
  TerminalIcon,
  UserIcon,
  ListIcon,
  DashboardIcon,
} from "../components/Icons";

export function AboutPage() {
  return (
    <div className="about-page-container">
      {/* Header */}
      <div className="page-header-box">
        <div className="badge-tag">SYSTEM SPECIFICATION &amp; ATTRIBUTION</div>
        <h1 className="page-title">About the Redux Toolkit Architecture &amp; Developer</h1>
        <p className="page-subtitle">
          In-depth technical review of Redux Toolkit feature slices, createAsyncThunk lifecycles, memoized createSelector pipelines, AuthContext separation, and offline PWA caching.
        </p>
      </div>

      <div className="about-grid-layout">
        {/* Left Column: Developer Profile */}
        <section className="about-column-card dev-profile-card">
          <div className="dev-header">
            <div className="dev-avatar-wrapper">
              <div className="dev-avatar">
                <UserIcon className="dev-avatar-icon" />
              </div>
              <span className="dev-online-dot"></span>
            </div>
            <div>
              <h2 className="dev-name">Yerassyl</h2>
              <p className="dev-title">Frontend Engineer &amp; React Architect</p>
              <span className="dev-badge">Lead Author &amp; Developer</span>
            </div>
          </div>

          <div className="dev-bio">
            <p>
              Engineering resilient web applications with React 19, Redux Toolkit, React Router v7,
              Firebase Authentication, and Progressive Web App offline capabilities. Designed with strict
              separation between Redux slices/selectors, API services, custom hooks, AuthContext, and UI components.
            </p>
          </div>

          <div className="dev-details-list">
            <div className="dev-detail-item">
              <span className="detail-label">Project:</span>
              <span className="detail-val">Task 8 — Redux Toolkit Refactoring</span>
            </div>
            <div className="dev-detail-item">
              <span className="detail-label">Course:</span>
              <span className="detail-val">React Advanced Engineering</span>
            </div>
            <div className="dev-detail-item">
              <span className="detail-label">Frameworks:</span>
              <span className="detail-val">React 19, Redux Toolkit, Router v7, Firebase</span>
            </div>
            <div className="dev-detail-item">
              <span className="detail-label">GitHub Repo:</span>
              <a
                href="https://github.com/etozheerassyl/react"
                target="_blank"
                rel="noreferrer"
                className="detail-val-link"
              >
                github.com/etozheerassyl/react
              </a>
            </div>
          </div>

          <div className="dev-skills-wrap">
            <span className="skill-pill">Redux Toolkit</span>
            <span className="skill-pill">createAsyncThunk</span>
            <span className="skill-pill">createSelector</span>
            <span className="skill-pill">extraReducers</span>
            <span className="skill-pill">Firebase Auth</span>
            <span className="skill-pill">Offline PWA</span>
            <span className="skill-pill">AbortSignal</span>
            <span className="skill-pill">Custom Hooks</span>
          </div>

          <div className="profile-quick-actions">
            <Link to="/items" className="btn btn-primary btn-block">
              <ListIcon />
              <span>Browse Redux Registry</span>
            </Link>
            <Link to="/dashboard" className="btn btn-outline btn-block">
              <DashboardIcon />
              <span>View Analytics Dashboard</span>
            </Link>
          </div>
        </section>

        {/* Right Column: Architectural Highlights */}
        <section className="about-column-card arch-breakdown-card">
          <div className="card-section-title">
            <TerminalIcon className="section-icon" />
            <h3>Redux Toolkit, Auth &amp; PWA Architecture</h3>
          </div>

          <div className="arch-features-list">
            <div className="arch-feature-item">
              <div className="feature-marker">01</div>
              <div className="feature-text">
                <h4>4 Feature-Based Slices &amp; Normalized Entities</h4>
                <p>
                  Configured in <code>src/store/store.js</code> via <code>configureStore</code>:{" "}
                  <code>assetsSlice</code> (normalized <code>entities</code> + paginated query cache),{" "}
                  <code>watchlistSlice</code> (per-UID pins, notes &amp; preferences),{" "}
                  <code>dashboardSlice</code> (scope &amp; alert SLA state), and{" "}
                  <code>networkLabSlice</code> (API logs &amp; chaos settings).
                </p>
              </div>
            </div>

            <div className="arch-feature-item">
              <div className="feature-marker">02</div>
              <div className="feature-text">
                <h4><code>createAsyncThunk</code> &amp; <code>extraReducers</code></h4>
                <p>
                  Async thunks handle list fetching (<code>fetchAssetsList</code>), detail fetching (<code>fetchAssetById</code>),
                  catalog fetching (<code>fetchFleetCatalog</code>), CRUD mutations, status cycling (<code>cycleAssetStatus</code>),
                  and watchlist persistence with full <code>pending</code>, <code>fulfilled</code>, and <code>rejected</code> handling.
                </p>
              </div>
            </div>

            <div className="arch-feature-item">
              <div className="feature-marker">03</div>
              <div className="feature-text">
                <h4>Memoized <code>createSelector</code> Derived State</h4>
                <p>
                  Memoized selectors (<code>selectDashboardMetrics</code>, <code>selectPinnedWatchlistSummary</code>,{" "}
                  <code>makeSelectAssetsListByQuery</code>, <code>selectReduxCacheSnapshot</code>) derive UI models
                  without duplicating state or firing redundant network calls.
                </p>
              </div>
            </div>

            <div className="arch-feature-item">
              <div className="feature-marker">04</div>
              <div className="feature-text">
                <h4>Retries, Stale Request Defense &amp; Debounced URL Sync</h4>
                <p>
                  Thunks automatically retry transient 500 errors, skip redundant calls via 30s <code>condition</code> guards,
                  and cancel superseded requests via <code>AbortSignal</code> + <code>requestId</code> checks. URL filters
                  remain in <code>useSearchParams</code> with 350ms debounced search.
                </p>
              </div>
            </div>

            <div className="arch-feature-item">
              <div className="feature-marker">05</div>
              <div className="feature-text">
                <h4>AuthContext Boundary &amp; Offline Service Worker</h4>
                <p>
                  Firebase Authentication remains cleanly encapsulated in <code>AuthContext</code> while temporary
                  modals/inputs stay local. Hand-written Service Worker precaching and Network-First API caching keep
                  the app installable and resilient offline.
                </p>
              </div>
            </div>
          </div>

          {/* Route Map */}
          <div className="route-map-box">
            <h4 className="map-title">APPLICATION ROUTE SITEMAP</h4>
            <div className="sitemap-grid">
              <div className="sitemap-node">
                <span className="route-path">/</span>
                <span className="route-name">Home Overview</span>
              </div>
              <div className="sitemap-node">
                <span className="route-path">/items</span>
                <span className="route-name">Redux Registry</span>
              </div>
              <div className="sitemap-node">
                <span className="route-path">/items/:id</span>
                <span className="route-name">Asset Detail &amp; Notes</span>
              </div>
              <div className="sitemap-node">
                <span className="route-path">/dashboard</span>
                <span className="route-name">Memoized Analytics</span>
              </div>
              <div className="sitemap-node">
                <span className="route-path">/login</span>
                <span className="route-name">Sign In + Google</span>
              </div>
              <div className="sitemap-node">
                <span className="route-path">/signup</span>
                <span className="route-name">Registration</span>
              </div>
              <div className="sitemap-node">
                <span className="route-path">/profile</span>
                <span className="route-name">Profile &amp; Watchlist</span>
              </div>
              <div className="sitemap-node">
                <span className="route-path">/about</span>
                <span className="route-name">Architecture</span>
              </div>
              <div className="sitemap-node">
                <span className="route-path">/offline</span>
                <span className="route-name">Offline &amp; SW Status</span>
              </div>
              <div className="sitemap-node">
                <span className="route-path">*</span>
                <span className="route-name">404 Recovery</span>
              </div>
            </div>
          </div>
        </section>
      </div>
    </div>
  );
}
export default AboutPage;
