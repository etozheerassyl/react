import { Activity, RefreshCw, WifiOff } from 'lucide-react';
import { useEffect, useState } from 'react';
import { Link, Outlet } from 'react-router-dom';
import { usePwa } from '../../context/PwaContext.jsx';
import {
  getApiTelemetrySnapshot,
  subscribeApiTelemetry,
} from '../../services/apiClient.js';
import { Navbar } from './Navbar.jsx';

export function RootLayout() {
  const { isOnline, swStatus, swVersion, updateWaiting, applyWaitingUpdate } = usePwa();
  const [showTelemetryDrawer, setShowTelemetryDrawer] = useState(false);
  const [apiLogs, setApiLogs] = useState(() => getApiTelemetrySnapshot());

  useEffect(() => {
    return subscribeApiTelemetry(setApiLogs);
  }, []);

  return (
    <div className="app-shell">
      <Navbar />

      {!isOnline && (
        <div className="system-banner offline" role="status">
          <WifiOff size={16} />
          <span>
            <strong>Offline Telemetry Mode:</strong> Serving cached application shell and previously visited API records.
          </span>
          <Link to="/offline" className="btn btn-secondary btn-sm">
            Offline Diagnostics
          </Link>
        </div>
      )}

      {updateWaiting && (
        <div className="system-banner update" role="status">
          <RefreshCw size={16} />
          <span>A newer version of AstraOps Service Worker is ready.</span>
          <button type="button" className="btn btn-primary btn-sm" onClick={applyWaitingUpdate}>
            Activate Update
          </button>
        </div>
      )}

      <main className="main-container">
        <Outlet />
      </main>

      {showTelemetryDrawer && (
        <div className="modal-backdrop" onClick={() => setShowTelemetryDrawer(false)}>
          <div className="modal-panel" onClick={(e) => e.stopPropagation()}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '0.9rem' }}>
              <div>
                <span className="eyebrow">Live Defense Inspector</span>
                <h2 style={{ margin: 0, fontSize: '1.2rem' }}>API &amp; Cache Telemetry Stream</h2>
              </div>
              <button type="button" className="btn btn-secondary btn-sm" onClick={() => setShowTelemetryDrawer(false)}>
                Close
              </button>
            </div>
            <p style={{ margin: '0 0 0.9rem', fontSize: '0.84rem', color: 'var(--text-secondary)' }}>
              Service Worker: <strong>{swStatus}</strong> {swVersion ? `(${swVersion})` : ''} · Connectivity:{' '}
              <strong>{isOnline ? 'Online' : 'Offline'}</strong>
            </p>
            <div style={{ display: 'grid', gap: '0.45rem', maxHeight: '360px', overflowY: 'auto' }}>
              {apiLogs.length === 0 ? (
                <p style={{ color: 'var(--text-muted)', fontSize: '0.85rem' }}>
                  No API calls logged in this session yet.
                </p>
              ) : (
                apiLogs.map((entry) => (
                  <div
                    key={entry.id}
                    style={{
                      padding: '0.55rem 0.75rem',
                      borderRadius: '8px',
                      background: 'var(--bg-base)',
                      border: '1px solid var(--border-subtle)',
                      fontFamily: 'var(--font-mono)',
                      fontSize: '0.76rem',
                      display: 'flex',
                      justifyContent: 'space-between',
                      gap: '0.75rem',
                      flexWrap: 'wrap',
                    }}
                  >
                    <span>
                      <strong style={{ color: entry.source === 'aborted' ? '#fbbf24' : '#34d399' }}>
                        {entry.method}
                      </strong>{' '}
                      {entry.endpoint}
                    </span>
                    <span style={{ color: 'var(--text-secondary)' }}>
                      [{entry.source}] · {entry.durationMs}ms
                    </span>
                  </div>
                ))
              )}
            </div>
          </div>
        </div>
      )}

      <footer className="app-footer">
        <div className="app-footer-inner">
          <div>
            <strong>AstraOps Command</strong> · Autonomous Robotics Registry, Mission CRUD &amp; Outcome Simulator PWA
          </div>
          <div style={{ display: 'flex', alignItems: 'center', gap: '0.85rem', flexWrap: 'wrap' }}>
            <span>SW: {swStatus}{swVersion ? ` · v${swVersion}` : ''}</span>
            <button
              type="button"
              className="btn btn-secondary btn-sm"
              onClick={() => setShowTelemetryDrawer(true)}
            >
              <Activity size={14} />
              API Telemetry ({apiLogs.length})
            </button>
          </div>
        </div>
      </footer>
    </div>
  );
}
