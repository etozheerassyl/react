import { AlertTriangle, Inbox, RefreshCw, X } from 'lucide-react';

export function PageLoader({ message = 'Synchronizing AstraOps subsystem...' }) {
  return (
    <div
      className="card"
      role="status"
      aria-live="polite"
      style={{
        padding: '3rem 1.5rem',
        textAlign: 'center',
        margin: '2rem auto',
        maxWidth: '520px',
      }}
    >
      <RefreshCw
        size={28}
        style={{ color: '#34d399', animation: 'spin 1.1s linear infinite', marginBottom: '0.6rem' }}
      />
      <style>{`@keyframes spin { to { transform: rotate(360deg); } }`}</style>
      <h2 style={{ margin: '0 0 0.35rem', fontSize: '1.1rem' }}>{message}</h2>
      <p style={{ margin: 0, color: 'var(--text-secondary)', fontSize: '0.88rem' }}>
        Preparing telemetry modules and route assets.
      </p>
    </div>
  );
}

export function SkeletonGrid({ count = 6 }) {
  return (
    <div className="robots-grid" aria-busy="true" aria-label="Loading robotic units">
      {Array.from({ length: count }, (_, idx) => (
        <div key={idx} className="card" style={{ display: 'grid', gap: '0.75rem' }}>
          <div style={{ display: 'flex', justifyContent: 'space-between' }}>
            <div className="skeleton-box" style={{ width: '90px', height: '22px' }} />
            <div className="skeleton-box" style={{ width: '75px', height: '22px' }} />
          </div>
          <div className="skeleton-box" style={{ width: '75%', height: '24px' }} />
          <div className="skeleton-box" style={{ width: '55%', height: '16px' }} />
          <div className="skeleton-box" style={{ width: '100%', height: '10px', marginTop: '0.4rem' }} />
          <div className="skeleton-box" style={{ width: '100%', height: '10px' }} />
          <div className="skeleton-box" style={{ width: '100%', height: '34px', marginTop: '0.4rem' }} />
        </div>
      ))}
    </div>
  );
}

export function ErrorBanner({ title = 'Telemetry Request Failed', message, onRetry }) {
  return (
    <div className="card" role="alert" style={{ borderColor: 'rgba(244, 63, 94, 0.4)' }}>
      <div style={{ display: 'flex', alignItems: 'flex-start', gap: '0.9rem', flexWrap: 'wrap' }}>
        <AlertTriangle size={24} style={{ color: '#fb7185', flexShrink: 0, marginTop: '2px' }} />
        <div style={{ flex: 1, minWidth: '220px' }}>
          <h3 style={{ margin: '0 0 0.25rem', fontSize: '1.02rem', color: '#fecdd3' }}>{title}</h3>
          <p style={{ margin: 0, color: 'var(--text-secondary)', fontSize: '0.9rem' }}>{message}</p>
        </div>
        {onRetry && (
          <button type="button" className="btn btn-secondary btn-sm" onClick={onRetry}>
            <RefreshCw size={15} />
            Retry Request
          </button>
        )}
      </div>
    </div>
  );
}

export function EmptyState({
  title = 'No Matching Records',
  description = 'Adjust your search query or active filter criteria to view matching units.',
  actionLabel,
  onAction,
}) {
  return (
    <div className="card" style={{ textAlign: 'center', padding: '2.75rem 1.5rem' }}>
      <Inbox size={34} style={{ color: 'var(--text-muted)', marginBottom: '0.5rem' }} />
      <h3 style={{ margin: '0 0 0.35rem', fontSize: '1.12rem' }}>{title}</h3>
      <p
        style={{
          margin: '0 auto 1.15rem',
          maxWidth: '46ch',
          color: 'var(--text-secondary)',
          fontSize: '0.9rem',
        }}
      >
        {description}
      </p>
      {actionLabel && onAction && (
        <button type="button" className="btn btn-outline" onClick={onAction}>
          {actionLabel}
        </button>
      )}
    </div>
  );
}

export function InlineAlert({ tone = 'info', message, onDismiss }) {
  if (!message) return null;
  return (
    <div className={`inline-alert ${tone}`} role="status">
      <span>{message}</span>
      {onDismiss && (
        <button
          type="button"
          className="icon-btn"
          style={{ width: '26px', height: '26px', background: 'transparent', border: 'none' }}
          onClick={onDismiss}
          aria-label="Dismiss notification"
        >
          <X size={15} />
        </button>
      )}
    </div>
  );
}
