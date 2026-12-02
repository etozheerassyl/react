import { HardDrive, RefreshCw, Wifi, WifiOff } from 'lucide-react';
import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { usePwa } from '../context/PwaContext.jsx';

export default function OfflinePage() {
  const {
    isOnline,
    swStatus,
    swVersion,
    swCacheSummary,
    probeConnectivity,
    refreshSwDiagnostics,
  } = usePwa();
  const [probing, setProbing] = useState(false);

  useEffect(() => {
    refreshSwDiagnostics();
  }, [refreshSwDiagnostics]);

  const handleProbe = async () => {
    setProbing(true);
    await probeConnectivity();
    refreshSwDiagnostics();
    setProbing(false);
  };

  return (
    <div style={{ maxWidth: '720px', margin: '1.5rem auto', display: 'grid', gap: '1.25rem' }}>
      <section className="card" style={{ textAlign: 'center', padding: '2.2rem 1.5rem' }}>
        <div style={{ marginBottom: '0.75rem', color: isOnline ? '#34d399' : '#fbbf24' }}>
          {isOnline ? <Wifi size={38} /> : <WifiOff size={38} />}
        </div>
        <span className="eyebrow">PWA Offline Resilience &amp; Cache Diagnostics</span>
        <h1 style={{ margin: '0 0 0.45rem', fontSize: '1.65rem' }}>
          {isOnline ? 'Telemetry Uplink Restored' : 'Operating in Offline Telemetry Mode'}
        </h1>
        <p style={{ margin: '0 auto 1.3rem', color: 'var(--text-secondary)', maxWidth: '54ch', fontSize: '0.92rem' }}>
          {isOnline
            ? 'Network connectivity is active. Service Worker caches your application shell and API responses using a Network-First strategy for seamless offline continuity.'
            : 'Live network resources are currently unreachable. You can continue browsing the precached AstraOps shell and previously cached robotic catalog & mission records.'}
        </p>

        <div style={{ display: 'flex', justifyContent: 'center', gap: '0.7rem', flexWrap: 'wrap' }}>
          <button type="button" className="btn btn-primary" onClick={handleProbe} disabled={probing}>
            <RefreshCw size={15} />
            {probing ? 'Probing Network...' : 'Verify Live Connection'}
          </button>
          <Link to="/items" className="btn btn-secondary">
            Browse Cached Fleet Units
          </Link>
          <Link to="/missions" className="btn btn-outline">
            Open Cached Missions
          </Link>
        </div>
      </section>

      <section className="card">
        <h2 style={{ margin: '0 0 0.7rem', fontSize: '1.1rem', display: 'flex', alignItems: 'center', gap: '0.45rem' }}>
          <HardDrive size={18} style={{ color: '#38bdf8' }} /> Active Service Worker Storage Buckets
        </h2>
        <p style={{ margin: '0 0 0.85rem', fontSize: '0.84rem', color: 'var(--text-secondary)' }}>
          Worker Status: <strong>{swStatus}</strong> {swVersion ? `· Build Hash ${swVersion}` : ''}
        </p>

        {swCacheSummary.length === 0 ? (
          <p style={{ margin: 0, fontSize: '0.84rem', color: 'var(--text-muted)' }}>
            Build and preview in production mode (`npm run build &amp;&amp; npm run preview` or deployed HTTPS URL) to inspect populated Cache Storage buckets.
          </p>
        ) : (
          <div style={{ display: 'grid', gap: '0.5rem' }}>
            {swCacheSummary.map((bucket) => (
              <div
                key={bucket.name}
                style={{
                  padding: '0.65rem 0.9rem',
                  borderRadius: '8px',
                  background: 'var(--bg-base)',
                  border: '1px solid var(--border-subtle)',
                  display: 'flex',
                  justifyContent: 'space-between',
                  fontFamily: 'var(--font-mono)',
                  fontSize: '0.8rem',
                }}
              >
                <span>{bucket.name}</span>
                <strong style={{ color: '#34d399' }}>{bucket.entries} cached responses</strong>
              </div>
            ))}
          </div>
        )}
      </section>
    </div>
  );
}
