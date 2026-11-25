import { useState, useEffect } from "react";
import { Link, useNavigate } from "react-router-dom";
import { useDispatch } from "react-redux";
import {
  ShieldIcon,
  UserIcon,
  MailIcon,
  KeyIcon,
  LogOutIcon,
  CheckCircleIcon,
  CopyIcon,
  ListIcon,
  DashboardIcon,
  CalendarIcon,
  AlertCircleIcon,
  StarIcon,
  ArrowRightIcon,
  TerminalIcon,
} from "../components/Icons";
import { useAuth } from "../context/AuthContext";
import { useWatchlist } from "../hooks/useWatchlist";
import { fetchFleetCatalog } from "../features/assets/assetsSlice";

export function ProfilePage() {
  const { user, logout, authActionLoading, authError } = useAuth();
  const {
    summary,
    preferences,
    isSavingPreferences,
    togglePin,
    savePreferences,
  } = useWatchlist();
  const dispatch = useDispatch();
  const navigate = useNavigate();
  const [copiedUid, setCopiedUid] = useState(false);
  const [prefBanner, setPrefBanner] = useState(null);

  // Ensure asset entities are populated so memoized selectPinnedWatchlistSummary resolves full details
  useEffect(() => {
    dispatch(fetchFleetCatalog());
  }, [dispatch]);

  const handleLogout = async () => {
    try {
      await logout();
      navigate("/login", { replace: true });
    } catch {
      // Error tracked in AuthContext
    }
  };

  const handleCopyUid = async () => {
    if (!user?.uid) return;
    try {
      await navigator.clipboard.writeText(user.uid);
      setCopiedUid(true);
      setTimeout(() => setCopiedUid(false), 2000);
    } catch {
      // Ignore clipboard failures in restricted contexts
    }
  };

  const handleDefaultScopeChange = async (e) => {
    const nextScope = e.target.value;
    await savePreferences({ defaultDepartmentScope: nextScope });
    setPrefBanner(`Default Dashboard Scope saved as "${nextScope}" for ${user?.email}.`);
    setTimeout(() => setPrefBanner(null), 3000);
  };

  return (
    <div className="profile-page-container">
      <div className="profile-card-shell">
        <div className="profile-banner-header">
          <div className="profile-identity-block">
            <div className="profile-avatar-lg">
              {user?.photoURL ? (
                <img
                  src={user.photoURL}
                  alt={user.displayName || "Operator Avatar"}
                  className="profile-avatar-img"
                />
              ) : (
                <UserIcon className="profile-avatar-icon" />
              )}
            </div>

            <div>
              <div className="auth-status-pill">
                <CheckCircleIcon />
                <span>PROTECTED ROUTE // AUTHENTICATED</span>
              </div>
              <h1 className="profile-heading">
                {user?.displayName || "Authenticated Operator"}
              </h1>
              <p className="profile-subheading">{user?.email}</p>
            </div>
          </div>

          <button
            type="button"
            className="btn btn-outline-danger"
            onClick={handleLogout}
            disabled={authActionLoading}
          >
            <LogOutIcon />
            <span>{authActionLoading ? "Signing Out..." : "Logout"}</span>
          </button>
        </div>

        {authError && (
          <div className="login-alert alert-error" role="alert">
            <AlertCircleIcon />
            <span>{authError}</span>
          </div>
        )}

        {prefBanner && (
          <div className="notification-banner banner-success">
            <CheckCircleIcon />
            <span>{prefBanner}</span>
          </div>
        )}

        <div className="profile-specs-grid">
          <div className="spec-card">
            <div className="spec-icon-wrap icon-status">
              <MailIcon />
            </div>
            <div className="spec-body">
              <span className="spec-label">Account Email</span>
              <span className="spec-value profile-mono-val">{user?.email}</span>
              <span className="spec-sub">
                {user?.emailVerified ? "Verified Identity" : "Email / Password Credential"}
              </span>
            </div>
          </div>

          <div className="spec-card">
            <div className="spec-icon-wrap icon-security">
              <KeyIcon />
            </div>
            <div className="spec-body">
              <span className="spec-label">Firebase UID</span>
              <div className="uid-copy-row">
                <code className="uid-code-pill">{user?.uid}</code>
                <button
                  type="button"
                  className="btn btn-sm btn-secondary"
                  onClick={handleCopyUid}
                  title="Copy Firebase UID"
                >
                  <CopyIcon />
                  <span>{copiedUid ? "Copied" : "Copy"}</span>
                </button>
              </div>
              <span className="spec-sub">Unique Firebase Authentication Identifier</span>
            </div>
          </div>

          <div className="spec-card">
            <div className="spec-icon-wrap icon-lead">
              <ShieldIcon />
            </div>
            <div className="spec-body">
              <span className="spec-label">Authentication Provider</span>
              <span className="spec-value">{user?.providerId || "password"}</span>
              <span className="spec-sub">Session persisted via AuthContext + Firebase</span>
            </div>
          </div>

          <div className="spec-card">
            <div className="spec-icon-wrap icon-date">
              <CalendarIcon />
            </div>
            <div className="spec-body">
              <span className="spec-label">Last Sign-In</span>
              <span className="spec-value">
                {user?.lastSignInTime
                  ? new Date(user.lastSignInTime).toLocaleString()
                  : "Current Session"}
              </span>
              <span className="spec-sub">
                Created:{" "}
                {user?.creationTime
                  ? new Date(user.creationTime).toLocaleDateString()
                  : "Active"}
              </span>
            </div>
          </div>
        </div>

        {/* Personalized Redux Watchlist & Operator Preferences Section */}
        <section className="profile-personalized-section">
          <div className="profile-personalized-header">
            <div className="card-section-title">
              <TerminalIcon className="section-icon" />
              <div>
                <h3>Personalized Operator Preferences &amp; Watchlist (Redux)</h3>
                <p className="section-subtitle">
                  Synced per Firebase UID in <code>watchlistSlice</code> and derived with memoized <code>selectPinnedWatchlistSummary</code>
                </p>
              </div>
            </div>

            <div className="profile-pref-control">
              <label htmlFor="pref-default-scope" className="control-label">
                Default Dashboard Scope
              </label>
              <select
                id="pref-default-scope"
                className="control-select"
                value={preferences.defaultDepartmentScope || "All"}
                disabled={isSavingPreferences}
                onChange={handleDefaultScopeChange}
              >
                <option value="All">Entire Fleet (All)</option>
                <option value="Defense & Security">Defense &amp; Security</option>
                <option value="Power & Energy">Power &amp; Energy</option>
                <option value="Data Communications">Data Communications</option>
                <option value="Cyber Defense">Cyber Defense</option>
                <option value="AI & Robotics">AI &amp; Robotics</option>
                <option value="Infrastructure">Infrastructure</option>
              </select>
            </div>
          </div>

          <div className="watchlist-kpi-strip">
            <div className="watchlist-kpi-pill">
              <span>Pinned Assets:</span>
              <strong>{summary.totalPinned}</strong>
            </div>
            <div className="watchlist-kpi-pill">
              <span>Critical / High Pinned:</span>
              <strong>{summary.criticalPinnedCount}</strong>
            </div>
            <div className="watchlist-kpi-pill">
              <span>Avg Pinned Health:</span>
              <strong>{summary.loadedCount ? `${summary.avgPinnedHealth}%` : "—"}</strong>
            </div>
          </div>

          {summary.items.length === 0 ? (
            <div className="watchlist-empty-box">
              <StarIcon className="watchlist-empty-icon" />
              <p>
                You have no pinned telemetry assets yet. Click the star button on any asset card in the{" "}
                <Link to="/items" className="detail-val-link">Registry</Link> to track it here.
              </p>
            </div>
          ) : (
            <div className="profile-watchlist-grid">
              {summary.items.map((asset) => (
                <div key={asset.id} className="profile-watchlist-item">
                  <div className="watchlist-item-top">
                    <Link to={`/items/${asset.id}`} className="watchlist-item-title">
                      #{String(asset.id).padStart(2, "0")} — {asset.name}
                    </Link>
                    <button
                      type="button"
                      className="btn btn-sm btn-outline"
                      onClick={() => togglePin(asset.id)}
                    >
                      Unpin
                    </button>
                  </div>
                  <div className="watchlist-item-meta">
                    <span>{asset.category}</span>
                    <span>•</span>
                    <span>{asset.status}</span>
                    <span>•</span>
                    <span>Health: {asset.systemHealth}%</span>
                  </div>
                  {asset.operatorNote && (
                    <p className="watchlist-item-note">
                      “{asset.operatorNote}”
                    </p>
                  )}
                  <Link to={`/items/${asset.id}`} className="watchlist-inspect-link">
                    <span>Inspect &amp; Edit Note</span>
                    <ArrowRightIcon />
                  </Link>
                </div>
              ))}
            </div>
          )}
        </section>

        <div className="profile-footer-actions">
          <Link to="/items" className="btn btn-primary">
            <ListIcon />
            <span>Open Assets Registry</span>
          </Link>
          <Link to="/dashboard" className="btn btn-secondary">
            <DashboardIcon />
            <span>Operations Dashboard</span>
          </Link>
        </div>
      </div>
    </div>
  );
}
export default ProfilePage;
