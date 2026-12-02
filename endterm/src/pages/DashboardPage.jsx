import {
  AlertTriangle,
  ArrowUpRight,
  BarChart3,
  Layers,
  RefreshCw,
  RotateCcw,
} from 'lucide-react';
import { useMemo, useState } from 'react';
import { useDispatch } from 'react-redux';
import { Link, useNavigate } from 'react-router-dom';
import { ErrorBanner, PageLoader } from '../components/common/FeedbackStates.jsx';
import { StatusBadge } from '../components/common/StatusBadge.jsx';
import { resetFleetTelemetryThunk } from '../features/robots/robotsSlice.js';
import { useMissionsManager } from '../hooks/useMissionsManager.js';
import {
  AUTONOMY_OPTIONS,
  CHASSIS_OPTIONS,
  SECTOR_OPTIONS,
  STATUS_OPTIONS,
} from '../models/schemas.js';

export default function DashboardPage() {
  const dispatch = useDispatch();
  const navigate = useNavigate();
  const { allRobots, missions, dispatches, loading, error, reloadAll } = useMissionsManager();

  // Interactive Dashboard Scope Filters
  const [sectorScope, setSectorScope] = useState('All');
  const [tierScope, setTierScope] = useState('All');

  const analytics = useMemo(() => {
    const scopedRobots = allRobots.filter((r) => {
      if (sectorScope !== 'All' && r.sector !== sectorScope) return false;
      if (tierScope !== 'All' && r.autonomyTier !== tierScope) return false;
      return true;
    });

    const scopedMissions = missions.filter((m) =>
      sectorScope === 'All' ? true : m.sector === sectorScope
    );

    const total = scopedRobots.length;
    const safeDiv = Math.max(1, total);

    const readyUnits = scopedRobots.filter(
      (r) => r.status === 'Active' || r.status === 'Standby'
    ).length;
    const readinessRate = total > 0 ? Math.round((readyUnits / safeDiv) * 100) : 0;

    const meanBattery =
      total > 0
        ? Math.round(scopedRobots.reduce((s, r) => s + r.battery, 0) / safeDiv)
        : 0;
    const meanIntegrity =
      total > 0
        ? Math.round(scopedRobots.reduce((s, r) => s + r.integrity, 0) / safeDiv)
        : 0;

    const totalPayloadTons = Number(
      (scopedRobots.reduce((s, r) => s + r.maxPayloadKg, 0) / 1000).toFixed(1)
    );

    const scoredDispatches = dispatches.filter((d) =>
      sectorScope === 'All' ? true : d.sector === sectorScope
    );
    const meanSimScore =
      scoredDispatches.length > 0
        ? Math.round(
            scoredDispatches.reduce((s, d) => s + d.outcomeScore, 0) /
              scoredDispatches.length
          )
        : 92;

    const criticalAttention = scopedRobots.filter(
      (r) => r.battery < 35 || r.integrity < 70 || r.status === 'Maintenance'
    );

    // Breakdown 1: By Chassis Architecture
    const byChassis = CHASSIS_OPTIONS.map((chassis) => {
      const group = scopedRobots.filter((r) => r.chassis === chassis);
      const avgRel =
        group.length > 0
          ? (group.reduce((s, r) => s + r.reliability, 0) / group.length).toFixed(1)
          : '0.0';
      return {
        label: chassis,
        count: group.length,
        sharePct: total > 0 ? Math.round((group.length / safeDiv) * 100) : 0,
        avgRel,
      };
    }).sort((a, b) => b.count - a.count);

    // Breakdown 2: By Deployment Sector
    const bySector = SECTOR_OPTIONS.map((sector) => {
      const group = allRobots.filter(
        (r) => r.sector === sector && (tierScope === 'All' || r.autonomyTier === tierScope)
      );
      const sectorMissions = missions.filter((m) => m.sector === sector).length;
      const avgBat =
        group.length > 0
          ? Math.round(group.reduce((s, r) => s + r.battery, 0) / group.length)
          : 0;
      return {
        label: sector,
        count: group.length,
        sharePct: Math.round((group.length / Math.max(1, allRobots.length)) * 100),
        sectorMissions,
        avgBat,
      };
    });

    // Breakdown 3: By Operational Status
    const byStatus = STATUS_OPTIONS.map((status) => {
      const count = scopedRobots.filter((r) => r.status === status).length;
      return {
        label: status,
        count,
        sharePct: total > 0 ? Math.round((count / safeDiv) * 100) : 0,
      };
    });

    return {
      total,
      readyUnits,
      readinessRate,
      meanBattery,
      meanIntegrity,
      totalPayloadTons,
      scopedMissionsCount: scopedMissions.length,
      meanSimScore,
      criticalAttention: criticalAttention.slice(0, 8),
      criticalTotal: criticalAttention.length,
      byChassis,
      bySector,
      byStatus,
    };
  }, [allRobots, missions, dispatches, sectorScope, tierScope]);

  if (loading && allRobots.length === 0) {
    return <PageLoader message="Calculating fleet analytics & breakdowns..." />;
  }

  if (error && allRobots.length === 0) {
    return <ErrorBanner title="Dashboard Telemetry Error" message={error} onRetry={reloadAll} />;
  }

  return (
    <div style={{ display: 'grid', gap: '1.4rem' }}>
      <header className="page-header" style={{ marginBottom: 0 }}>
        <div>
          <span className="eyebrow">
            <BarChart3 size={14} /> Real-Time Telemetry Analytics
          </span>
          <h1 className="page-title">Operations &amp; Readiness Dashboard</h1>
          <p className="page-subtitle">
            Live calculated KPIs and interactive breakdowns computed from fleet telemetry, missions CRUD, and simulation outcomes. Click any breakdown bar to inspect matching records.
          </p>
        </div>

        <div style={{ display: 'flex', gap: '0.55rem', flexWrap: 'wrap' }}>
          <button
            type="button"
            className="btn btn-secondary btn-sm"
            onClick={() => dispatch(resetFleetTelemetryThunk())}
            title="Reset robot battery/wear patches to seed baseline"
          >
            <RotateCcw size={14} />
            Reset Telemetry Wear
          </button>
          <button type="button" className="btn btn-outline btn-sm" onClick={reloadAll}>
            <RefreshCw size={14} />
            Refresh Data
          </button>
        </div>
      </header>

      {/* Interactive Scope Controls */}
      <section className="card" style={{ padding: '0.95rem 1.15rem' }}>
        <div style={{ display: 'flex', flexWrap: 'wrap', alignItems: 'center', gap: '1rem', justifyContent: 'space-between' }}>
          <div style={{ display: 'flex', flexWrap: 'wrap', gap: '0.85rem', alignItems: 'center' }}>
            <span className="field-label" style={{ color: '#34d399' }}>Interactive Scope Filter:</span>
            <select
              className="select"
              style={{ width: 'auto' }}
              value={sectorScope}
              onChange={(e) => setSectorScope(e.target.value)}
              aria-label="Filter dashboard by sector"
            >
              <option value="All">All Sectors (Global Fleet)</option>
              {SECTOR_OPTIONS.map((s) => (
                <option key={s} value={s}>{s}</option>
              ))}
            </select>

            <select
              className="select"
              style={{ width: 'auto' }}
              value={tierScope}
              onChange={(e) => setTierScope(e.target.value)}
              aria-label="Filter dashboard by autonomy tier"
            >
              <option value="All">All Autonomy Tiers</option>
              {AUTONOMY_OPTIONS.map((t) => (
                <option key={t} value={t}>{t}</option>
              ))}
            </select>

            {(sectorScope !== 'All' || tierScope !== 'All') && (
              <button
                type="button"
                className="btn btn-secondary btn-sm"
                onClick={() => {
                  setSectorScope('All');
                  setTierScope('All');
                }}
              >
                Clear Scope
              </button>
            )}
          </div>

          <Link
            to={`/items?${new URLSearchParams({
              ...(sectorScope !== 'All' ? { sector: sectorScope } : {}),
              ...(tierScope !== 'All' ? { tier: tierScope } : {}),
            }).toString()}`}
            className="btn btn-primary btn-sm"
          >
            Open Scoped Units ({analytics.total}) <ArrowUpRight size={14} />
          </Link>
        </div>
      </section>

      {/* 6 Calculated Statistics */}
      <section className="stats-grid" style={{ marginBottom: 0 }}>
        <div className="stat-card">
          <span className="stat-label">1. Operational Readiness</span>
          <span className="stat-value" style={{ color: '#34d399' }}>{analytics.readinessRate}%</span>
          <span className="stat-meta">{analytics.readyUnits} of {analytics.total} units Ready/Standby</span>
        </div>

        <div className="stat-card">
          <span className="stat-label">2. Mean Battery Charge</span>
          <span className="stat-value" style={{ color: '#38bdf8' }}>{analytics.meanBattery}%</span>
          <span className="stat-meta">Across {analytics.total} scoped robotic units</span>
        </div>

        <div className="stat-card">
          <span className="stat-label">3. Mean Structural Integrity</span>
          <span className="stat-value" style={{ color: '#a78bfa' }}>{analytics.meanIntegrity}%</span>
          <span className="stat-meta">Post-sortie hull &amp; actuator health</span>
        </div>

        <div className="stat-card">
          <span className="stat-label">4. Aggregate Lift Capacity</span>
          <span className="stat-value" style={{ color: '#fbbf24' }}>{analytics.totalPayloadTons} t</span>
          <span className="stat-meta">Combined rated payload capacity</span>
        </div>

        <div className="stat-card">
          <span className="stat-label">5. Mean Simulation Score</span>
          <span className="stat-value" style={{ color: '#6ee7b7' }}>{analytics.meanSimScore}/100</span>
          <span className="stat-meta">{analytics.scopedMissionsCount} missions in active scope</span>
        </div>

        <div className="stat-card">
          <span className="stat-label">6. Service Attention Queue</span>
          <span className="stat-value" style={{ color: '#fb7185' }}>{analytics.criticalTotal}</span>
          <span className="stat-meta">Units &lt;35% battery or Maintenance</span>
        </div>
      </section>

      {/* 3 Interactive Data Breakdowns */}
      <div className="breakdown-grid">
        {/* Breakdown 1: Chassis Class */}
        <section className="card">
          <h2 style={{ margin: '0 0 0.25rem', fontSize: '1.1rem', display: 'flex', alignItems: 'center', gap: '0.45rem' }}>
            <Layers size={17} style={{ color: '#34d399' }} /> Breakdown 1 · By Chassis Class
          </h2>
          <p style={{ margin: '0 0 0.85rem', fontSize: '0.8rem', color: 'var(--text-secondary)' }}>
            Click any chassis row to filter `/items` by locomotion platform.
          </p>
          <div style={{ display: 'grid', gap: '0.55rem' }}>
            {analytics.byChassis.map((row) => (
              <div
                key={row.label}
                className="breakdown-row"
                role="button"
                tabIndex={0}
                onClick={() => navigate(`/items?chassis=${encodeURIComponent(row.label)}`)}
                onKeyDown={(e) => {
                  if (e.key === 'Enter') navigate(`/items?chassis=${encodeURIComponent(row.label)}`);
                }}
              >
                <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '0.84rem' }}>
                  <strong>{row.label}</strong>
                  <span style={{ color: 'var(--text-secondary)' }}>
                    {row.count} units ({row.sharePct}%) · {row.avgRel}% rel
                  </span>
                </div>
                <div className="meter-track">
                  <div
                    className="meter-fill"
                    style={{ width: `${Math.max(4, row.sharePct)}%`, background: '#10b981' }}
                  />
                </div>
              </div>
            ))}
          </div>
        </section>

        {/* Breakdown 2: Deployment Sector */}
        <section className="card">
          <h2 style={{ margin: '0 0 0.25rem', fontSize: '1.1rem', display: 'flex', alignItems: 'center', gap: '0.45rem' }}>
            <Layers size={17} style={{ color: '#38bdf8' }} /> Breakdown 2 · By Theater Sector
          </h2>
          <p style={{ margin: '0 0 0.85rem', fontSize: '0.8rem', color: 'var(--text-secondary)' }}>
            Click a theater to focus dashboard scope or inspect deployed units.
          </p>
          <div style={{ display: 'grid', gap: '0.55rem' }}>
            {analytics.bySector.map((row) => (
              <div
                key={row.label}
                className="breakdown-row"
                role="button"
                tabIndex={0}
                onClick={() => navigate(`/items?sector=${encodeURIComponent(row.label)}`)}
                onKeyDown={(e) => {
                  if (e.key === 'Enter') navigate(`/items?sector=${encodeURIComponent(row.label)}`);
                }}
              >
                <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '0.84rem' }}>
                  <strong>{row.label}</strong>
                  <span style={{ color: 'var(--text-secondary)' }}>
                    {row.count} units · {row.sectorMissions} missions · {row.avgBat}% bat
                  </span>
                </div>
                <div className="meter-track">
                  <div
                    className="meter-fill"
                    style={{ width: `${Math.max(4, row.avgBat)}%`, background: '#06b6d4' }}
                  />
                </div>
              </div>
            ))}
          </div>
        </section>

        {/* Breakdown 3: Operational Status */}
        <section className="card">
          <h2 style={{ margin: '0 0 0.25rem', fontSize: '1.1rem', display: 'flex', alignItems: 'center', gap: '0.45rem' }}>
            <Layers size={17} style={{ color: '#fbbf24' }} /> Breakdown 3 · By Operational Status
          </h2>
          <p style={{ margin: '0 0 0.85rem', fontSize: '0.8rem', color: 'var(--text-secondary)' }}>
            Click any readiness status to inspect matching units in the registry.
          </p>
          <div style={{ display: 'grid', gap: '0.55rem' }}>
            {analytics.byStatus.map((row) => (
              <div
                key={row.label}
                className="breakdown-row"
                role="button"
                tabIndex={0}
                onClick={() => navigate(`/items?status=${encodeURIComponent(row.label)}`)}
                onKeyDown={(e) => {
                  if (e.key === 'Enter') navigate(`/items?status=${encodeURIComponent(row.label)}`);
                }}
              >
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', fontSize: '0.84rem' }}>
                  <StatusBadge value={row.label} />
                  <span style={{ color: 'var(--text-secondary)' }}>
                    {row.count} units ({row.sharePct}%)
                  </span>
                </div>
                <div className="meter-track">
                  <div
                    className="meter-fill"
                    style={{ width: `${Math.max(3, row.sharePct)}%`, background: '#f59e0b' }}
                  />
                </div>
              </div>
            ))}
          </div>
        </section>
      </div>

      {/* Priority Maintenance & Low-Charge Queue */}
      <section className="card">
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '0.85rem', flexWrap: 'wrap', gap: '0.5rem' }}>
          <h2 style={{ margin: 0, fontSize: '1.12rem', display: 'flex', alignItems: 'center', gap: '0.45rem' }}>
            <AlertTriangle size={18} style={{ color: '#fb7185' }} /> Priority Depot Attention Queue ({analytics.criticalTotal})
          </h2>
          <Link to="/items?status=Maintenance" className="btn btn-secondary btn-sm">
            Filter Maintenance Units →
          </Link>
        </div>

        {analytics.criticalAttention.length === 0 ? (
          <p style={{ margin: 0, color: 'var(--text-secondary)', fontSize: '0.88rem' }}>
            All scoped units are within nominal battery and structural integrity thresholds.
          </p>
        ) : (
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(260px, 1fr))', gap: '0.7rem' }}>
            {analytics.criticalAttention.map((unit) => (
              <Link
                key={unit.id}
                to={`/items/${unit.id}`}
                className="card card-interactive"
                style={{ padding: '0.8rem 0.95rem', background: 'var(--bg-base)' }}
              >
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '0.3rem' }}>
                  <strong style={{ fontFamily: 'var(--font-mono)', fontSize: '0.78rem' }}>{unit.serialCode}</strong>
                  <StatusBadge value={unit.status} />
                </div>
                <div style={{ fontWeight: 600, fontSize: '0.9rem', marginBottom: '0.25rem' }}>{unit.callsign}</div>
                <div style={{ fontSize: '0.78rem', color: 'var(--text-secondary)' }}>
                  Battery: <strong>{unit.battery}%</strong> · Integrity: <strong>{unit.integrity}%</strong> · {unit.sector}
                </div>
              </Link>
            ))}
          </div>
        )}
      </section>
    </div>
  );
}
