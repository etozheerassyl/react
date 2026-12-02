import {
  Bot,
  Download,
  LogOut,
  Menu,
  ShieldCheck,
  User,
  Wifi,
  WifiOff,
  X,
} from 'lucide-react';
import { useState } from 'react';
import { Link, NavLink, useNavigate } from 'react-router-dom';
import { useAuth } from '../../context/AuthContext.jsx';
import { usePwa } from '../../context/PwaContext.jsx';
import { usePersonalProfile } from '../../hooks/usePersonalProfile.js';

export function Navbar() {
  const [menuOpen, setMenuOpen] = useState(false);
  const { user, isAuthenticated, logout } = useAuth();
  const { isOnline, canInstall, promptInstall } = usePwa();
  const { favoriteIds } = usePersonalProfile();
  const navigate = useNavigate();

  const closeMenu = () => setMenuOpen(false);

  const handleLogout = async () => {
    closeMenu();
    await logout();
    navigate('/login');
  };

  return (
    <header className="navbar">
      <div className="navbar-inner">
        <Link to="/" className="brand-link" onClick={closeMenu}>
          <span className="brand-mark" aria-hidden="true">
            <Bot size={20} />
          </span>
          <span>
            AstraOps
            <span className="brand-sub">Autonomous Dispatch</span>
          </span>
        </Link>

        <nav className={`nav-links ${menuOpen ? 'open' : ''}`} aria-label="Main navigation">
          <NavLink to="/" end className="nav-item" onClick={closeMenu}>
            Home
          </NavLink>
          <NavLink to="/items" className="nav-item" onClick={closeMenu}>
            Fleet Units
          </NavLink>
          <NavLink to="/missions" className="nav-item" onClick={closeMenu}>
            Missions &amp; Sim
          </NavLink>
          <NavLink to="/dashboard" className="nav-item" onClick={closeMenu}>
            Dashboard
          </NavLink>
          <NavLink to="/about" className="nav-item" onClick={closeMenu}>
            About
          </NavLink>
          <NavLink to="/profile" className="nav-item" onClick={closeMenu}>
            Profile
            {favoriteIds.length > 0 && (
              <span className="nav-count-pill">{favoriteIds.length}</span>
            )}
          </NavLink>
        </nav>

        <div className="nav-actions">
          <span
            className={`connectivity-pill ${isOnline ? 'online' : 'offline'}`}
            title={
              isOnline
                ? 'Telemetry link online — Service Worker active'
                : 'Offline mode — Serving cached app shell & API records'
            }
          >
            {isOnline ? <Wifi size={13} /> : <WifiOff size={13} />}
            <span>{isOnline ? 'Online' : 'Offline'}</span>
          </span>

          {canInstall && (
            <button
              type="button"
              className="btn btn-outline btn-sm"
              onClick={promptInstall}
              title="Install AstraOps PWA"
            >
              <Download size={14} />
              Install App
            </button>
          )}

          {isAuthenticated ? (
            <>
              <Link to="/profile" className="user-chip" title={user.email}>
                <ShieldCheck size={15} style={{ color: '#34d399', flexShrink: 0 }} />
                <span>{user.displayName}</span>
              </Link>
              <button
                type="button"
                className="btn btn-secondary btn-sm"
                onClick={handleLogout}
                title="Sign out"
              >
                <LogOut size={14} />
                Logout
              </button>
            </>
          ) : (
            <>
              <Link to="/login" className="btn btn-secondary btn-sm">
                <User size={14} />
                Login
              </Link>
              <Link to="/signup" className="btn btn-primary btn-sm">
                Sign Up
              </Link>
            </>
          )}

          <button
            type="button"
            className="mobile-menu-btn"
            onClick={() => setMenuOpen((prev) => !prev)}
            aria-label="Toggle navigation menu"
            aria-expanded={menuOpen}
          >
            {menuOpen ? <X size={19} /> : <Menu size={19} />}
          </button>
        </div>
      </div>
    </header>
  );
}
