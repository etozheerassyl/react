import { Link } from "react-router-dom";
import {
  ShieldIcon,
  ListIcon,
  DashboardIcon,
  LogInIcon,
  ActivityIcon,
  ArrowRightIcon,
  CheckCircleIcon,
  TerminalIcon,
  UserIcon,
  DownloadIcon,
  WifiIcon,
  StarIcon,
} from "../components/Icons";
import { useFleetSummary } from "../hooks/useAssets";
import { useWatchlist } from "../hooks/useWatchlist";
import { useAuth } from "../context/AuthContext";
import { usePwa } from "../pwa/PwaContext";
import { CachedDataBanner } from "../components/PwaBanners";
import heroImg from "../assets/hero.png";

export function HomePage() {
  const { stats, dataSource, cachedAt, dataUpdatedAt, isLoading, isFetching, refetch } = useFleetSummary();
  const { pinnedCount } = useWatchlist();
  const { isAuthenticated } = useAuth();
  const { canInstall, isInstalled, promptInstall } = usePwa();

  return (
    <div className="home-page-container">
      <CachedDataBanner
        dataSource={dataSource}
        cachedAt={cachedAt}
        dataUpdatedAt={dataUpdatedAt}
        onRetry={refetch}
        isFetching={isFetching}
      />

      {/* Hero Section */}
      <section className="hero-banner-section">
        <div className="hero-content">
          <div className="hero-badge">
            <span className="hero-badge-dot"></span>
            <span>AEGIS TELEMETRY PLATFORM v8.0 // REDUX TOOLKIT</span>
          </div>

          <h1 className="hero-title">
            Redux Toolkit Global State &amp; Offline-First Telemetry PWA
          </h1>

          <p className="hero-description">
            Refactored onto <strong>Redux Toolkit</strong> (<code>configureStore</code>, 4 feature slices,{" "}
            <code>createAsyncThunk</code>, <code>extraReducers</code>, and memoized{" "}
            <code>createSelector</code>) while preserving <strong>Firebase Authentication</strong>,
            debounced URL search &amp; filters, personalized operator watchlists, and installable{" "}
            <strong>Service Worker</strong> offline support.
          </p>

          <div className="hero-actions-row">
            <Link to="/items" className="btn btn-primary btn-lg">
              <ListIcon className="btn-icon" />
              <span>Explore Assets Registry</span>
              <ArrowRightIcon className="btn-icon-right" />
            </Link>

            <Link to="/dashboard" className="btn btn-secondary btn-lg">
              <DashboardIcon className="btn-icon" />
              <span>Operations Dashboard</span>
            </Link>

            <Link to="/items?watchlist=true" className="btn btn-outline btn-lg">
              <StarIcon className="btn-icon" filled={pinnedCount > 0} />
              <span>Watchlist ({pinnedCount})</span>
            </Link>

            {canInstall && !isInstalled && (
              <button
                type="button"
                className="btn btn-primary btn-lg"
                onClick={promptInstall}
              >
                <DownloadIcon className="btn-icon" />
                <span>Install PWA</span>
              </button>
            )}

            <Link to="/offline" className="btn btn-outline btn-lg">
              <WifiIcon className="btn-icon" />
              <span>Offline &amp; SW Status</span>
            </Link>

            {isAuthenticated ? (
              <Link to="/profile" className="btn btn-outline btn-lg">
                <UserIcon className="btn-icon" />
                <span>Operator Profile</span>
              </Link>
            ) : (
              <Link to="/login" className="btn btn-outline btn-lg">
                <LogInIcon className="btn-icon" />
                <span>Sign In / Register</span>
              </Link>
            )}
          </div>

          {/* Quick Metrics Bar */}
          <div className="hero-metrics-bar">
            <div className="metric-item">
              <span className="metric-val">{isLoading ? "..." : stats?.totalCount ?? "12"}</span>
              <span className="metric-lbl">Monitored Assets</span>
            </div>
            <div className="metric-divider"></div>
            <div className="metric-item">
              <span className="metric-val">{isLoading ? "..." : `${stats?.activeRate ?? 75}%`}</span>
              <span className="metric-lbl">Active Readiness</span>
            </div>
            <div className="metric-divider"></div>
            <div className="metric-item">
              <span className="metric-val">{isLoading ? "..." : `${stats?.avgHealth ?? 92}%`}</span>
              <span className="metric-lbl">Average Health</span>
            </div>
            <div className="metric-divider"></div>
            <div className="metric-item">
              <span className="metric-val">
                {isLoading ? "..." : `$${((stats?.totalBudget ?? 2600000) / 1000000).toFixed(2)}M`}
              </span>
              <span className="metric-lbl">Allocated Budget</span>
            </div>
          </div>
        </div>

        {/* Hero Visual Graphic / Image */}
        <div className="hero-visual-card">
          <div className="hero-image-wrapper">
            <img
              src={heroImg}
              alt="Aegis Core Futuristic Telemetry Node"
              className="hero-image"
              onError={(e) => {
                e.currentTarget.style.display = "none";
                e.currentTarget.nextElementSibling.style.display = "flex";
              }}
            />
            <div className="hero-graphic-fallback" style={{ display: "none" }}>
              <ShieldIcon className="fallback-hero-icon" />
              <span>Aegis Defense Architecture</span>
            </div>
            <div className="hero-image-overlay">
              <div className="overlay-pill">
                <ActivityIcon className="pill-icon" />
                <span>Redux Toolkit + SW Cache + Firebase Auth</span>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Navigation Quick Links Cards */}
      <section className="home-nav-grid-section">
        <div className="section-header-compact">
          <h2 className="section-title">Application Modules &amp; Routes</h2>
          <p className="section-subtitle">
            Global async state powered by Redux Toolkit slices &amp; thunks while preserving URL params, AuthContext, and offline PWA support
          </p>
        </div>

        <div className="nav-cards-grid">
          <Link to="/items" className="nav-feature-card">
            <div className="card-feature-header">
              <div className="feature-icon-box icon-emerald">
                <ListIcon />
              </div>
              <span className="route-pill">/items</span>
            </div>
            <h3 className="feature-title">Redux Assets Registry</h3>
            <p className="feature-desc">
              Debounced URL search, status/category/priority/watchlist filters, sorting, and pagination powered by <code>fetchAssetsList</code> thunk &amp; normalized selectors.
            </p>
            <div className="card-feature-link">
              <span>View Registry</span>
              <ArrowRightIcon />
            </div>
          </Link>

          <Link to="/dashboard" className="nav-feature-card">
            <div className="card-feature-header">
              <div className="feature-icon-box icon-cyan">
                <DashboardIcon />
              </div>
              <span className="route-pill">/dashboard</span>
            </div>
            <h3 className="feature-title">Operations Dashboard</h3>
            <p className="feature-desc">
              5 live telemetry KPIs, 3 breakdowns, health-tier filtering, and alert acknowledgement derived via memoized <code>createSelector</code> without duplicate API calls.
            </p>
            <div className="card-feature-link">
              <span>Open Dashboard</span>
              <ArrowRightIcon />
            </div>
          </Link>

          <Link to="/profile" className="nav-feature-card">
            <div className="card-feature-header">
              <div className="feature-icon-box icon-purple">
                <UserIcon />
              </div>
              <span className="route-pill">/profile</span>
            </div>
            <h3 className="feature-title">Protected Profile &amp; Watchlist</h3>
            <p className="feature-desc">
              Guarded route displaying your Firebase identity alongside your personalized Redux Watchlist, field notes, and saved scope preferences.
            </p>
            <div className="card-feature-link">
              <span>Open Profile</span>
              <ArrowRightIcon />
            </div>
          </Link>

          <Link to="/login" className="nav-feature-card">
            <div className="card-feature-header">
              <div className="feature-icon-box icon-amber">
                <LogInIcon />
              </div>
              <span className="route-pill">/login &amp; /signup</span>
            </div>
            <h3 className="feature-title">Firebase Authentication</h3>
            <p className="feature-desc">
              Email/Password sign-in, validated registration, Google popup login, and persistent <code>AuthContext</code> sessions synced cleanly with personalized slices.
            </p>
            <div className="card-feature-link">
              <span>Authenticate</span>
              <ArrowRightIcon />
            </div>
          </Link>
        </div>
      </section>

      {/* Architecture Highlights */}
      <section className="architecture-highlights-section">
        <div className="highlights-box">
          <div className="highlights-header">
            <TerminalIcon className="highlights-icon" />
            <div>
              <h3 className="highlights-title">Task 8 Redux Toolkit + Full-Stack PWA Architecture</h3>
              <p className="highlights-sub">Normalized feature slices, createAsyncThunk, extraReducers, createSelector memoization, AuthContext, and offline Service Worker</p>
            </div>
          </div>
          <div className="highlights-grid">
            <div className="highlight-pill">
              <CheckCircleIcon className="check-icon" />
              <span>configureStore + 4 Feature-Based Slices</span>
            </div>
            <div className="highlight-pill">
              <CheckCircleIcon className="check-icon" />
              <span>createAsyncThunk + extraReducers Lifecycle</span>
            </div>
            <div className="highlight-pill">
              <CheckCircleIcon className="check-icon" />
              <span>Memoized createSelector Derived State</span>
            </div>
            <div className="highlight-pill">
              <CheckCircleIcon className="check-icon" />
              <span>AbortSignal Stale Defense + Auto Retries</span>
            </div>
            <div className="highlight-pill">
              <CheckCircleIcon className="check-icon" />
              <span>Debounced URL Params + Personalized Watchlist</span>
            </div>
            <div className="highlight-pill">
              <CheckCircleIcon className="check-icon" />
              <span>Installable PWA + Service Worker + Firebase Auth</span>
            </div>
          </div>
        </div>
      </section>
    </div>
  );
}
export default HomePage;
