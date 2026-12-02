import { Compass, Home } from 'lucide-react';
import { Link, useLocation } from 'react-router-dom';

export default function NotFoundPage() {
  const location = useLocation();

  return (
    <div
      className="card"
      style={{
        maxWidth: '580px',
        margin: '3rem auto',
        padding: '2.75rem 1.75rem',
        textAlign: 'center',
      }}
    >
      <span className="badge badge-amber" style={{ marginBottom: '0.75rem' }}>
        404 · Uncharted Telemetry Sector
      </span>
      <h1 style={{ margin: '0 0 0.5rem', fontSize: '1.8rem' }}>Route Not Found</h1>
      <p style={{ margin: '0 auto 1.4rem', color: 'var(--text-secondary)', maxWidth: '46ch' }}>
        No AstraOps command view is registered at{' '}
        <code style={{ color: '#fcd34d' }}>{location.pathname}</code>. Verify the URL or return to an active telemetry console.
      </p>

      <div style={{ display: 'flex', justifyContent: 'center', gap: '0.75rem', flexWrap: 'wrap' }}>
        <Link to="/" className="btn btn-primary">
          <Home size={15} /> Return Home
        </Link>
        <Link to="/items" className="btn btn-secondary">
          <Compass size={15} /> Open Fleet Registry
        </Link>
      </div>
    </div>
  );
}
