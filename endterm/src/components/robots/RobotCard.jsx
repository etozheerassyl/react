import { ArrowUpRight, BatteryCharging, Cpu, MapPin, Rocket, Star, Weight } from 'lucide-react';
import { memo } from 'react';
import { Link } from 'react-router-dom';
import { StatusBadge } from '../common/StatusBadge.jsx';

export const RobotCard = memo(function RobotCard({
  robot,
  isFavorite,
  onToggleFavorite,
}) {
  const batteryColor =
    robot.battery >= 65 ? '#10b981' : robot.battery >= 35 ? '#f59e0b' : '#f43f5e';

  return (
    <article className="card card-interactive" style={{ display: 'flex', flexDirection: 'column', gap: '0.85rem' }}>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: '0.5rem' }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: '0.45rem', flexWrap: 'wrap' }}>
          <span
            style={{
              fontFamily: 'var(--font-mono)',
              fontSize: '0.75rem',
              color: 'var(--text-secondary)',
              padding: '0.15rem 0.45rem',
              borderRadius: '6px',
              background: 'var(--bg-base)',
              border: '1px solid var(--border-subtle)',
            }}
          >
            {robot.serialCode}
          </span>
          <StatusBadge value={robot.status} />
        </div>

        <button
          type="button"
          className={`icon-btn ${isFavorite ? 'favorited' : ''}`}
          onClick={() => onToggleFavorite(robot.id, robot.callsign)}
          aria-label={isFavorite ? `Remove ${robot.callsign} from watchlist` : `Add ${robot.callsign} to watchlist`}
          title={isFavorite ? 'Pinned to Watchlist' : 'Pin to Watchlist'}
        >
          <Star size={16} fill={isFavorite ? 'currentColor' : 'none'} />
        </button>
      </div>

      <div>
        <h3 style={{ margin: '0 0 0.2rem', fontSize: '1.06rem', lineHeight: 1.3 }}>
          <Link to={`/items/${robot.id}`} style={{ color: 'inherit' }}>
            {robot.callsign}
          </Link>
        </h3>
        <p style={{ margin: 0, fontSize: '0.8rem', color: 'var(--text-secondary)' }}>
          {robot.chassis} · {robot.manufacturer}
        </p>
      </div>

      <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '0.5rem', fontSize: '0.8rem', color: 'var(--text-secondary)' }}>
        <span style={{ display: 'inline-flex', alignItems: 'center', gap: '0.35rem' }}>
          <MapPin size={14} style={{ color: '#38bdf8', flexShrink: 0 }} />
          {robot.sector}
        </span>
        <span style={{ display: 'inline-flex', alignItems: 'center', gap: '0.35rem' }}>
          <Weight size={14} style={{ color: '#a78bfa', flexShrink: 0 }} />
          {robot.maxPayloadKg} kg max
        </span>
        <span style={{ display: 'inline-flex', alignItems: 'center', gap: '0.35rem', gridColumn: '1 / -1' }}>
          <Cpu size={14} style={{ color: '#34d399', flexShrink: 0 }} />
          {robot.autonomyTier} · {robot.powerSource}
        </span>
      </div>

      <div className="meter-row">
        <div className="meter-header">
          <span style={{ display: 'inline-flex', alignItems: 'center', gap: '0.3rem' }}>
            <BatteryCharging size={13} /> Battery Reserve
          </span>
          <strong style={{ fontFamily: 'var(--font-mono)', color: 'var(--text-primary)' }}>
            {robot.battery}%
          </strong>
        </div>
        <div className="meter-track">
          <div
            className="meter-fill"
            style={{ width: `${robot.battery}%`, background: batteryColor }}
          />
        </div>
      </div>

      <div
        style={{
          marginTop: 'auto',
          paddingTop: '0.7rem',
          borderTop: '1px solid var(--border-subtle)',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          gap: '0.5rem',
        }}
      >
        <span style={{ fontSize: '0.78rem', color: 'var(--text-muted)' }}>
          Reliability <strong style={{ color: '#6ee7b7' }}>{robot.reliability}%</strong> · {robot.completedMissions} sorties
        </span>

        <div style={{ display: 'flex', gap: '0.4rem' }}>
          <Link
            to={`/missions?robotId=${robot.id}`}
            className="btn btn-secondary btn-sm"
            title="Assign to Mission Simulator"
          >
            <Rocket size={13} />
            Dispatch
          </Link>
          <Link to={`/items/${robot.id}`} className="btn btn-outline btn-sm">
            Specs
            <ArrowUpRight size={13} />
          </Link>
        </div>
      </div>
    </article>
  );
});
