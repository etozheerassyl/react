import { useEffect, useState } from "react";
import { NavLink, Link, useLocation, useNavigate } from "react-router-dom";
import {
  ShieldIcon,
  HomeIcon,
  ListIcon,
  DashboardIcon,
  InfoIcon,
  LogInIcon,
  LogOutIcon,
  UserIcon,
  UserPlusIcon,
  TerminalIcon,
  SpinnerIcon,
  WifiIcon,
  WifiOffIcon,
  DownloadIcon,
  CheckCircleIcon,
  StarIcon,
} from "./Icons";
import { useAuth } from "../context/AuthContext";
import { usePwa } from "../pwa/PwaContext";
import { useWatchlist } from "../hooks/useWatchlist";

export function NavBar({ onOpenDefenseLab }) {
  const { user, isAuthenticated, authLoading, logout } = useAuth();
  const { isOnline, canInstall, isInstalled, promptInstall } = usePwa();
  const { pinnedCount } = useWatchlist();
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const navigate = useNavigate();
  const location = useLocation();

  useEffect(() => {
    setMobileMenuOpen(false);
  }, [location.pathname, location.search]);

  useEffect(() => {
    if (!mobileMenuOpen) return;
    const handleKeyDown = (e) => {
      if (e.key === "Escape") setMobileMenuOpen(false);
    };
    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [mobileMenuOpen]);

  const handleLogout = async () => {
    try {
      await logout();
      setMobileMenuOpen(false);
      navigate("/login");
    } catch {
      // AuthContext records any sign-out error
    }
  };

  const handleInstall = async () => {
    await promptInstall();
    setMobileMenuOpen(false);
  };

  const navLinkClass = ({ isActive }) =>
    `nav-link ${isActive ? "nav-link-active" : ""}`;

  return (
    <header className="aegis-navbar-header">
      {mobileMenuOpen && (
        <div
          className="mobile-nav-backdrop"
          aria-hidden="true"
          onClick={() => setMobileMenuOpen(false)}
        />
      )}

      <div className="navbar-container">
        {/* Brand Logo & Live Connectivity Status */}
        <div className="navbar-brand-section">
          <Link to="/" className="navbar-brand-logo">
            <div className="brand-icon-wrapper">
              <ShieldIcon className="brand-icon" />
            </div>
            <div className="brand-text">
              <span className="brand-title">AEGIS<span className="brand-accent">CORE</span></span>
              <span className="brand-subtitle">Redux Toolkit · Telemetry PWA</span>
            </div>
          </Link>

          <Link
            to="/offline"
            className={`system-live-badge ${isOnline ? "badge-online" : "badge-offline"}`}
            title={isOnline ? "Online — click for Offline & SW cache status" : "Offline mode — click to open Offline Center"}
          >
            <span className={`live-dot ${isOnline ? "pulse" : ""}`}></span>
            <span className="live-text">{isOnline ? "ONLINE · RTK" : "OFFLINE · CACHED"}</span>
          </Link>
        </div>

        {/* Desktop & Mobile Navigation Links */}
        <nav
          id="primary-navigation"
          className={`navbar-links ${mobileMenuOpen ? "mobile-open" : ""}`}
          aria-label="Primary Navigation"
        >
          <NavLink to="/" end className={navLinkClass} onClick={() => setMobileMenuOpen(false)}>
            <HomeIcon className="nav-icon" />
            <span>Home</span>
          </NavLink>

          <NavLink to="/items" className={navLinkClass} onClick={() => setMobileMenuOpen(false)}>
            <ListIcon className="nav-icon" />
            <span>Registry</span>
          </NavLink>

          <NavLink to="/dashboard" className={navLinkClass} onClick={() => setMobileMenuOpen(false)}>
            <DashboardIcon className="nav-icon" />
            <span>Dashboard</span>
          </NavLink>

          <NavLink to="/about" className={navLinkClass} onClick={() => setMobileMenuOpen(false)}>
            <InfoIcon className="nav-icon" />
            <span>About</span>
          </NavLink>

          <NavLink to="/offline" className={navLinkClass} onClick={() => setMobileMenuOpen(false)}>
            {isOnline ? <WifiIcon className="nav-icon" /> : <WifiOffIcon className="nav-icon" />}
            <span>Offline</span>
          </NavLink>

          {isAuthenticated && (
            <NavLink to="/profile" className={navLinkClass} onClick={() => setMobileMenuOpen(false)}>
              <UserIcon className="nav-icon" />
              <span>Profile</span>
            </NavLink>
          )}

          {/* Mobile Quick Controls (Watchlist + Install + Redux Lab) */}
          <div className="navbar-mobile-pwa">
            <Link
              to="/items?watchlist=true"
              className="btn btn-sm btn-secondary btn-block"
              onClick={() => setMobileMenuOpen(false)}
            >
              <StarIcon className="nav-icon" filled={pinnedCount > 0} />
              <span>Pinned Watchlist ({pinnedCount})</span>
            </Link>
            {canInstall && !isInstalled && (
              <button type="button" className="btn btn-sm btn-primary btn-block" onClick={handleInstall}>
                <DownloadIcon className="nav-icon" />
                <span>Install Aegis Core App</span>
              </button>
            )}
            {onOpenDefenseLab && (
              <button
                type="button"
                className="btn btn-sm btn-defense-lab btn-block"
                onClick={() => {
                  setMobileMenuOpen(false);
                  onOpenDefenseLab();
                }}
              >
                <TerminalIcon className="nav-icon" />
                <span>Open Redux, SW &amp; Net Lab</span>
              </button>
            )}
          </div>

          {/* Mobile Auth Section */}
          <div className="navbar-mobile-auth">
            {authLoading ? (
              <div className="auth-checking-pill">
                <SpinnerIcon className="spin" />
                <span>Checking session...</span>
              </div>
            ) : isAuthenticated ? (
              <div className="user-profile-mobile">
                <Link to="/profile" className="user-name" onClick={() => setMobileMenuOpen(false)}>
                  {user?.email || user?.displayName}
                </Link>
                <button type="button" className="btn btn-sm btn-outline-danger" onClick={handleLogout}>
                  <LogOutIcon className="nav-icon" />
                  <span>Logout</span>
                </button>
              </div>
            ) : (
              <div className="mobile-auth-links-row">
                <NavLink to="/login" className={navLinkClass} onClick={() => setMobileMenuOpen(false)}>
                  <LogInIcon className="nav-icon" />
                  <span>Login</span>
                </NavLink>
                <NavLink to="/signup" className={navLinkClass} onClick={() => setMobileMenuOpen(false)}>
                  <UserPlusIcon className="nav-icon" />
                  <span>Signup</span>
                </NavLink>
              </div>
            )}
          </div>
        </nav>

        {/* Right Section: Watchlist + Install + Lab + Auth State Controls */}
        <div className="navbar-actions">
          <Link
            to="/items?watchlist=true"
            className={`watchlist-nav-pill desktop-only-pill ${pinnedCount > 0 ? "has-pins" : ""}`}
            title="View pinned Watchlist assets"
          >
            <StarIcon className="btn-icon" filled={pinnedCount > 0} />
            <span>{pinnedCount}</span>
          </Link>

          {canInstall && !isInstalled && (
            <button
              type="button"
              className="btn btn-sm btn-primary btn-install-pwa"
              onClick={handleInstall}
              title="Install Aegis Core as a standalone PWA"
            >
              <DownloadIcon className="btn-icon" />
              <span className="install-btn-text">Install App</span>
            </button>
          )}

          {isInstalled && (
            <span className="pwa-installed-pill desktop-only-pill" title="Running as installed PWA">
              <CheckCircleIcon className="btn-icon" />
              <span>PWA Installed</span>
            </span>
          )}

          {onOpenDefenseLab && (
            <button
              type="button"
              className="btn btn-sm btn-defense-lab"
              onClick={onOpenDefenseLab}
              title="Open Redux store, network & Service Worker inspector"
            >
              <TerminalIcon className="btn-icon" />
              <span className="lab-btn-text">Redux &amp; Net Lab</span>
            </button>
          )}

          {authLoading ? (
            <div className="auth-checking-pill desktop-only-pill">
              <SpinnerIcon className="spin" />
              <span>Session...</span>
            </div>
          ) : isAuthenticated ? (
            <div className="user-badge-container">
              <Link to="/profile" className="user-profile-link" title="View protected Profile page">
                <div className="user-avatar">
                  {user?.photoURL ? (
                    <img src={user.photoURL} alt={user.displayName || "Profile"} className="user-avatar-img" />
                  ) : (
                    <UserIcon />
                  )}
                </div>
                <div className="user-meta">
                  <span className="user-handle">{user?.displayName || user?.email}</span>
                  <span className="user-clearance">Profile</span>
                </div>
              </Link>
              <button
                type="button"
                className="btn btn-sm btn-outline-danger btn-nav-logout"
                onClick={handleLogout}
                title="Sign out of Firebase session"
              >
                <LogOutIcon />
                <span className="logout-btn-text">Logout</span>
              </button>
            </div>
          ) : (
            <div className="auth-nav-buttons">
              <NavLink
                to="/login"
                className={({ isActive }) => `btn btn-sm btn-secondary ${isActive ? "active" : ""}`}
              >
                <LogInIcon className="btn-icon" />
                <span>Login</span>
              </NavLink>
              <NavLink
                to="/signup"
                className={({ isActive }) => `btn btn-sm btn-primary-login ${isActive ? "active" : ""}`}
              >
                <UserPlusIcon className="btn-icon" />
                <span>Signup</span>
              </NavLink>
            </div>
          )}

          {/* Mobile Menu Hamburger */}
          <button
            type="button"
            className="mobile-menu-toggle"
            aria-label="Toggle Navigation Menu"
            aria-expanded={mobileMenuOpen}
            aria-controls="primary-navigation"
            onClick={() => setMobileMenuOpen((prev) => !prev)}
          >
            <span className={`bar ${mobileMenuOpen ? "bar-1-open" : ""}`}></span>
            <span className={`bar ${mobileMenuOpen ? "bar-2-open" : ""}`}></span>
            <span className={`bar ${mobileMenuOpen ? "bar-3-open" : ""}`}></span>
          </button>
        </div>
      </div>
    </header>
  );
}
