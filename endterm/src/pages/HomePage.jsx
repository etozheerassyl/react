import {
  Activity,
  ArrowRight,
  Bot,
  Compass,
  Layers,
  Rocket,
  ShieldCheck,
  Zap,
} from 'lucide-react';
import { useMemo } from 'react';
import { Link } from 'react-router-dom';
import { StatusBadge } from '../components/common/StatusBadge.jsx';
import { RobotCard } from '../components/robots/RobotCard.jsx';
import { useMissionsManager } from '../hooks/useMissionsManager.js';
import { usePersonalProfile } from '../hooks/usePersonalProfile.js';
import { SECTOR_OPTIONS } from '../models/schemas.js';

export default function HomePage() {
  const { allRobots, missions, dispatches, summaryStats } = useMissionsManager();
  const { isRobotFavorite, toggleFavoriteRobot, isAuthenticated, user } = usePersonalProfile();

  const fleetHighlights = useMemo(() => {
    const total = allRobots.length || 120;
    const activeCount = allRobots.filter((r) => r.status === 'Active' || r.status === 'Standby').length;
    const avgBattery =
      allRobots.length > 0
        ? Math.round(allRobots.reduce((s, r) => s + r.battery, 0) / allRobots.length)
        : 76;
    const featured = [...allRobots]
      .filter((r) => r.status === 'Active')
      .sort((a, b) => b.reliability - a.reliability)
      .slice(0, 3);

    return { total, activeCount, avgBattery, featured };
  }, [allRobots]);

  return (
    <div style={{ display: 'grid', gap: '2rem' }}>
      {/* Hero Section */}
      <section
        className="card"
        style={{
          padding: '2.2rem 1.8rem',
          background:
            'linear-gradient(135deg, rgba(16, 185, 129, 0.14) 0%, rgba(13, 27, 40, 0.96) 55%, rgba(6, 182, 212, 0.12) 100%)',
          borderColor: 'rgba(52, 211, 153, 0.32)',
        }}
      >
        <span className="eyebrow">
          <Compass size={14} /> Planetary &amp; Extreme-Environment Robotics Command
        </span>
        <h1 style={{ margin: '0 0 0.65rem', fontSize: 'clamp(1.85rem, 3.4vw, 2.7rem)', lineHeight: 1.15 }}>
          Orchestrate Autonomous Robotic Fleets &amp; Simulate High-Hazard Field Sorties
        </h1>
        <p style={{ margin: '0 0 1.4rem', color: 'var(--text-secondary)', maxWidth: '68ch', fontSize: '1rem' }}>
          AstraOps connects <strong>{fleetHighlights.total} autonomous robotic units</strong> with real-time{' '}
          <strong>Field Mission CRUD</strong> and a physics-backed <strong>Telemetry Dispatch Simulator</strong> — installable as an offline-capable Progressive Web App.
        </p>

        <div style={{ display: 'flex', flexWrap: 'wrap', gap: '0.75rem' }}>
          <Link to="/items" className="btn btn-primary">
            <Bot size={16} />
            Explore {fleetHighlights.total} Fleet Units
            <ArrowRight size={15} />
          </Link>
          <Link to="/missions" className="btn btn-secondary">
            <Rocket size={16} />
            Manage Missions &amp; Run Simulator
          </Link>
          <Link to="/dashboard" className="btn btn-outline">
            <Activity size={16} />
            Live Telemetry Dashboard
          </Link>
          {!isAuthenticated && (
            <Link to="/signup" className="btn btn-secondary">
              <ShieldCheck size={16} />
              Operator Sign Up
            </Link>
          )}
        </div>

        {isAuthenticated && (
          <p style={{ margin: '1rem 0 0', fontSize: '0.83rem', color: '#6ee7b7' }}>
            Signed in as <strong>{user.displayName}</strong> — your watchlist, field notes, and bookmarked simulations sync persistently to your operator profile.
          </p>
        )}
      </section>

      {/* Live Snapshot Metrics */}
      <section className="stats-grid" style={{ marginBottom: 0 }}>
        <div className="stat-card">
          <span className="stat-label">Registered Autonomous Units</span>
          <span className="stat-value" style={{ color: '#34d399' }}>{fleetHighlights.total}</span>
          <span className="stat-meta">{fleetHighlights.activeCount} ready for immediate sortie</span>
        </div>
        <div className="stat-card">
          <span className="stat-label">Mean Fleet Battery Reserve</span>
          <span className="stat-value" style={{ color: '#38bdf8' }}>{fleetHighlights.avgBattery}%</span>
          <span className="stat-meta">Updated live after dispatch simulations</span>
        </div>
        <div className="stat-card">
          <span className="stat-label">Field Missions (CRUD)</span>
          <span className="stat-value" style={{ color: '#fbbf24' }}>{summaryStats.totalMissions || missions.length}</span>
          <span className="stat-meta">{summaryStats.completedMissions} completed · {summaryStats.activeOrReadyMissions} ready/active</span>
        </div>
        <div className="stat-card">
          <span className="stat-label">Simulated Sortie Logs</span>
          <span className="stat-value" style={{ color: '#c4b5fd' }}>{dispatches.length}</span>
          <span className="stat-meta">Mean mission outcome score: {summaryStats.avgOutcomeScore}/100</span>
        </div>
      </section>

      {/* Quick Sector Navigation */}
      <section className="card">
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '0.9rem', flexWrap: 'wrap', gap: '0.5rem' }}>
          <div>
            <span className="eyebrow"><Layers size={13} /> Deployment Theaters</span>
            <h2 style={{ margin: 0, fontSize: '1.2rem' }}>Jump to Operational Sector</h2>
          </div>
          <Link to="/items" style={{ fontSize: '0.85rem', color: '#34d399' }}>
            View full filtered registry →
          </Link>
        </div>

        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(195px, 1fr))', gap: '0.7rem' }}>
          {SECTOR_OPTIONS.map((sector) => {
            const count = allRobots.filter((r) => r.sector === sector).length;
            return (
              <Link
                key={sector}
                to={`/items?sector=${encodeURIComponent(sector)}`}
                className="card card-interactive"
                style={{ padding: '0.9rem 1rem', background: 'var(--bg-base)' }}
              >
                <div style={{ fontWeight: 600, fontSize: '0.92rem', marginBottom: '0.2rem' }}>{sector}</div>
                <div style={{ fontSize: '0.78rem', color: 'var(--text-secondary)' }}>
                  {count || 20} deployed units →
                </div>
              </Link>
            );
          })}
        </div>
      </section>

      {/* Featured Top-Reliability Units */}
      {fleetHighlights.featured.length > 0 && (
        <section>
          <div className="page-header" style={{ marginBottom: '1rem' }}>
            <div>
              <span className="eyebrow"><Zap size={13} /> Peak Telemetry Rating</span>
              <h2 style={{ margin: 0, fontSize: '1.3rem' }}>Top-Rated Ready Units</h2>
            </div>
            <Link to="/items?status=Active&sort=reliability-desc" className="btn btn-secondary btn-sm">
              All Active Units <ArrowRight size={14} />
            </Link>
          </div>

          <div className="robots-grid">
            {fleetHighlights.featured.map((robot) => (
              <RobotCard
                key={robot.id}
                robot={robot}
                isFavorite={isRobotFavorite(robot.id)}
                onToggleFavorite={toggleFavoriteRobot}
              />
            ))}
          </div>
        </section>
      )}

      {/* Active Missions Preview */}
      {missions.length > 0 && (
        <section className="card">
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '0.85rem', flexWrap: 'wrap', gap: '0.5rem' }}>
            <div>
              <span className="eyebrow">Secondary Entity + Custom Workflow</span>
              <h2 style={{ margin: 0, fontSize: '1.2rem' }}>Priority Field Missions</h2>
            </div>
            <Link to="/missions" className="btn btn-outline btn-sm">
              Open Mission Control →
            </Link>
          </div>

          <div style={{ display: 'grid', gap: '0.65rem' }}>
            {missions.slice(0, 3).map((m) => (
              <div
                key={m.id}
                style={{
                  padding: '0.8rem 1rem',
                  borderRadius: '10px',
                  background: 'var(--bg-base)',
                  border: '1px solid var(--border-subtle)',
                  display: 'flex',
                  justifyContent: 'space-between',
                  alignItems: 'center',
                  flexWrap: 'wrap',
                  gap: '0.75rem',
                }}
              >
                <div>
                  <div style={{ display: 'flex', alignItems: 'center', gap: '0.45rem', flexWrap: 'wrap' }}>
                    <strong style={{ fontFamily: 'var(--font-mono)', fontSize: '0.82rem', color: '#34d399' }}>
                      {m.code}
                    </strong>
                    <strong>{m.title}</strong>
                    <StatusBadge value={m.status} />
                    <StatusBadge value={m.hazardLevel} prefix="Hazard" />
                  </div>
                  <div style={{ fontSize: '0.8rem', color: 'var(--text-secondary)', marginTop: '0.2rem' }}>
                    {m.sector} · {m.objectiveType} · {m.requiredPayloadKg} kg payload
                  </div>
                </div>
                <Link to={`/missions?missionId=${m.id}`} className="btn btn-secondary btn-sm">
                  Configure Sortie
                </Link>
              </div>
            ))}
          </div>
        </section>
      )}
    </div>
  );
}
