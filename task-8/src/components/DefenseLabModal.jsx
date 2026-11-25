import { useState } from "react";
import {
  CloseIcon,
  TerminalIcon,
  RefreshIcon,
} from "./Icons";
import { usePwa } from "../pwa/PwaContext";

export function DefenseLabModal({
  isOpen,
  onClose,
  apiLogs = [],
  apiConfig,
  cacheEntries = [],
  telemetryStats = null,
  cachePolicy = { staleTimeMs: 30000, gcTimeMs: 300000 },
  onUpdateApiConfig,
  onResetDatabase,
  onInvalidateCache,
  onTriggerRaceConditionDemo,
  isTestingRaceCondition = false,
  raceTestLogs = [],
  onClearLogs,
}) {
  const [activeTab, setActiveTab] = useState("cache-inspector");
  const {
    isOnline,
    swState,
    swVersion,
    swStatus,
    swCaches,
    refreshSwStatus,
    checkForUpdate,
    simulateUpdateBanner,
  } = usePwa();

  if (!isOpen) return null;

  return (
    <div className="modal-backdrop" onClick={onClose}>
      <div className="modal-dialog defense-modal-dialog" onClick={(e) => e.stopPropagation()}>
        <div className="modal-header">
          <div className="modal-title-wrap">
            <TerminalIcon className="modal-icon defense-glow-icon" />
            <div>
              <h3 className="modal-title">Redux Toolkit, Network &amp; PWA Inspector</h3>
              <p className="modal-subtitle">
                Inspect normalized Redux slice caches, createAsyncThunk race defense, automatic retries, and Service Worker buckets
              </p>
            </div>
          </div>
          <button type="button" className="modal-close-btn" onClick={onClose}>
            <CloseIcon />
          </button>
        </div>

        {/* Tab Navigation */}
        <div className="defense-tabs-nav">
          <button
            type="button"
            className={`defense-tab-btn ${activeTab === "cache-inspector" ? "active" : ""}`}
            onClick={() => setActiveTab("cache-inspector")}
          >
            ⚡ Redux Cache ({cacheEntries.length})
          </button>
          <button
            type="button"
            className={`defense-tab-btn ${activeTab === "race-conditions" ? "active" : ""}`}
            onClick={() => setActiveTab("race-conditions")}
          >
            🛡️ Stale &amp; Race Defense
          </button>
          <button
            type="button"
            className={`defense-tab-btn ${activeTab === "selectors-slices" ? "active" : ""}`}
            onClick={() => setActiveTab("selectors-slices")}
          >
            🧩 Slices &amp; Selectors
          </button>
          <button
            type="button"
            className={`defense-tab-btn ${activeTab === "live-logs" ? "active" : ""}`}
            onClick={() => setActiveTab("live-logs")}
          >
            📡 Live API Logs ({apiLogs.length})
          </button>
          <button
            type="button"
            className={`defense-tab-btn ${activeTab === "api-settings" ? "active" : ""}`}
            onClick={() => setActiveTab("api-settings")}
          >
            ⚙️ API Chaos &amp; Retries
          </button>
          <button
            type="button"
            className={`defense-tab-btn ${activeTab === "pwa-sw" ? "active" : ""}`}
            onClick={() => {
              setActiveTab("pwa-sw");
              refreshSwStatus();
            }}
          >
            📱 PWA &amp; Service Worker
          </button>
        </div>

        <div className="defense-tab-content">
          {/* TAB 0: REDUX SLICE CACHE INSPECTOR */}
          {activeTab === "cache-inspector" && (
            <div className="defense-section">
              <div className="defense-callout">
                <h4>Normalized Redux Entity Store &amp; Request Deduplication</h4>
                <p>
                  All asset records live once inside <code>state.assets.entities</code>. List pages, detail views, and dashboard analytics store only IDs + metadata, preventing state duplication across slices.
                </p>
                <ul>
                  <li><strong>Thunk <code>condition</code> Guard ({cachePolicy.staleTimeMs / 1000}s Freshness):</strong> Revisiting fresh queries or dispatching concurrent identical thunks skips redundant network calls automatically.</li>
                  <li><strong>Mutation Refresh:</strong> <code>createAsset</code>, <code>updateAsset</code>, <code>cycleAssetStatus</code>, <code>deleteAsset</code>, and <code>resetAssetsDatabase</code> update normalized entities via <code>extraReducers</code> and refresh affected active queries.</li>
                </ul>
              </div>

              <div className="logs-header-bar">
                <h5>Tracked Redux Query Slots ({cacheEntries.length})</h5>
                {onInvalidateCache && (
                  <button
                    type="button"
                    className="btn btn-sm btn-secondary"
                    onClick={onInvalidateCache}
                  >
                    <RefreshIcon />
                    <span>Mark All Stale &amp; Revalidate</span>
                  </button>
                )}
              </div>

              <div className="logs-table-container">
                {cacheEntries.length === 0 ? (
                  <div className="empty-logs">No Redux thunk queries recorded yet. Navigate to Home, Registry, or Dashboard.</div>
                ) : (
                  <table className="logs-table">
                    <thead>
                      <tr>
                        <th>Redux Slice Key</th>
                        <th>Thunk State</th>
                        <th>Freshness</th>
                        <th>Source</th>
                        <th>Updated</th>
                      </tr>
                    </thead>
                    <tbody>
                      {cacheEntries.map((entry) => (
                        <tr key={entry.queryHash}>
                          <td className="log-op">
                            <code>{JSON.stringify(entry.queryKey)}</code>
                          </td>
                          <td>
                            <span className={`status-badge ${entry.status === "success" ? "success" : entry.status === "error" ? "error" : "pending"}`}>
                              {entry.status.toUpperCase()}
                            </span>
                          </td>
                          <td>
                            <span className={`status-badge ${entry.isStale ? "pending" : "success"}`}>
                              {entry.isStale ? "STALE" : "FRESH"}
                            </span>
                          </td>
                          <td>
                            <code>{entry.dataSource}</code>
                          </td>
                          <td className="log-time">
                            {entry.dataUpdatedAt ? new Date(entry.dataUpdatedAt).toLocaleTimeString() : "—"}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                )}
              </div>
            </div>
          )}

          {/* TAB 1: RACE CONDITIONS */}
          {activeTab === "race-conditions" && (
            <div className="defense-section">
              <div className="defense-callout">
                <h4>Preventing Stale Requests with <code>AbortSignal</code> &amp; <code>requestId</code></h4>
                <p>
                  When an operator changes URL search/filters or switches from <strong>/items/1</strong> (slow) to <strong>/items/2</strong> (fast):
                </p>
                <ul>
                  <li><strong>Promise Cancellation:</strong> Our custom Redux hooks call <code>promise.abort()</code> on superseded <code>createAsyncThunk</code> dispatches, triggering <code>thunkAPI.signal</code> inside <code>services/service.js</code>.</li>
                  <li><strong><code>action.meta.requestId</code> Guard:</strong> <code>extraReducers</code> verifies <code>current.requestId === action.meta.requestId</code> before committing <code>fulfilled</code> or <code>rejected</code> state.</li>
                </ul>
              </div>

              <div className="code-comparison-box">
                <div className="code-pane danger-pane">
                  <span className="code-header">❌ Naive Thunk / Effect (Stale Overwrite)</span>
                  <pre>
{`useEffect(() => {
  getItemById(id).then((res) => {
    // BUG: Slow response from previous ID
    // overwrites the newly selected asset!
    dispatch(setDetailItem(res.item));
  });
}, [id]);`}
                  </pre>
                </div>
                <div className="code-pane success-pane">
                  <span className="code-header">✅ Our Redux Toolkit Implementation</span>
                  <pre>
{`// Hook aborts superseded thunk + extraReducers checks requestId
if (prev.id !== key) prev.promise?.abort();
const promise = dispatch(fetchAssetById({ id: key }));
// In extraReducers:
if (current.requestId !== action.meta.requestId) return;`}
                  </pre>
                </div>
              </div>

              <div className="live-test-card">
                <div className="live-test-header">
                  <div>
                    <h5>Live Thunk Race-Condition Simulator</h5>
                    <p>Dispatches real API calls via <code>runRaceConditionSimulation</code> thunk (check Live API Logs tab afterwards!).</p>
                  </div>
                  <button
                    type="button"
                    className="btn btn-primary"
                    disabled={isTestingRaceCondition}
                    onClick={onTriggerRaceConditionDemo}
                  >
                    {isTestingRaceCondition ? "Simulating Thunk Race..." : "Trigger Live Simulation"}
                  </button>
                </div>

                {raceTestLogs && raceTestLogs.length > 0 && (
                  <div className="race-test-timeline">
                    {raceTestLogs.map((log, idx) => (
                      <div key={idx} className={`timeline-entry ${log.type}`}>
                        <span className="timeline-time">{log.time}</span>
                        <span className="timeline-badge">{log.tag}</span>
                        <span className="timeline-text">{log.text || log.message}</span>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </div>
          )}

          {/* TAB 2: SLICES & MEMOIZED SELECTORS */}
          {activeTab === "selectors-slices" && (
            <div className="defense-section">
              <div className="defense-callout">
                <h4>4 Feature-Based Slices &amp; Memoized <code>createSelector</code> Pipeline</h4>
                <ul>
                  <li><code>assets</code> — Normalized <code>entities</code>, paginated <code>listCache</code>, <code>detailMetaById</code>, <code>catalogMeta</code>, and CRUD/status thunks.</li>
                  <li><code>watchlist</code> — Personalized per-UID pinned asset IDs, operator field notes, and saved preferences.</li>
                  <li><code>dashboard</code> — Department scope, health-tier filter, and critical alert acknowledgements.</li>
                  <li><code>networkLab</code> — Simulated network chaos config, live request/retry/abort logs, and race simulation thunk.</li>
                </ul>
              </div>

              <div className="code-pane success-pane single-pane">
                <span className="code-header">✅ Memoized Derived Analytics (Zero Redundant API Calls)</span>
                <pre>
{`export const selectDashboardMetrics = createSelector(
  [
    selectCatalogAssets,
    selectCatalogMeta,
    selectDashboardCategory,
    selectDashboardHealthTierFilter,
    selectAcknowledgedAlertIds,
    selectPinnedIds,
  ],
  (assets, meta, category, healthTier, ackIds, pinnedIds) =>
    computeFleetStats(assets, category, healthTier, ackIds, pinnedIds)
);`}
                </pre>
              </div>
            </div>
          )}

          {/* TAB 3: LIVE API LOGS */}
          {activeTab === "live-logs" && (
            <div className="defense-section">
              <div className="logs-header-bar">
                <div>
                  <h5>Real-Time API Telemetry (Stored in <code>state.networkLab.apiLogs</code>)</h5>
                  {telemetryStats && (
                    <span className="logs-count">
                      OK: {telemetryStats.successCount} · Retries: {telemetryStats.retryCount} · Aborted: {telemetryStats.abortedCount} · Errors: {telemetryStats.errorCount}
                    </span>
                  )}
                </div>
                {onClearLogs && apiLogs.length > 0 && (
                  <button type="button" className="btn btn-sm btn-outline" onClick={onClearLogs}>
                    Clear Logs
                  </button>
                )}
              </div>
              <div className="logs-table-container">
                {apiLogs.length === 0 ? (
                  <div className="empty-logs">No API requests recorded yet. Fresh Redux slice hits avoid hitting the network layer.</div>
                ) : (
                  <table className="logs-table">
                    <thead>
                      <tr>
                        <th>Time</th>
                        <th>Event</th>
                        <th>Endpoint / Thunk Op</th>
                        <th>Delay</th>
                        <th>Status</th>
                      </tr>
                    </thead>
                    <tbody>
                      {apiLogs.map((log) => (
                        <tr key={log.id + "-" + log.type} className={`log-row log-${log.type}`}>
                          <td className="log-time">{log.timestamp}</td>
                          <td className="log-type">{log.type.replace("request_", "").toUpperCase()}</td>
                          <td className="log-op"><code>{log.operation}</code></td>
                          <td className="log-delay">{log.delay}ms</td>
                          <td className="log-status">
                            {log.type === "request_success" && <span className="status-badge success">200 OK ({log.source})</span>}
                            {log.type === "request_retry" && <span className="status-badge pending">AUTO RETRY</span>}
                            {log.type === "request_failed" && <span className="status-badge error">500 ERROR ({log.error})</span>}
                            {log.type === "request_aborted" && <span className="status-badge error">ABORTED</span>}
                            {log.type === "request_start" && <span className="status-badge pending">IN FLIGHT...</span>}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                )}
              </div>
            </div>
          )}

          {/* TAB 4: API LATENCY CONFIG */}
          {activeTab === "api-settings" && (
            <div className="defense-section">
              <div className="defense-callout">
                <h4>Simulated API Network Conditions &amp; Retry Verification</h4>
                <p>
                  Raise error probability to observe automatic 1x thunk retries on transient 500 errors and UI retry recovery buttons when both attempts fail.
                </p>
              </div>

              <div className="config-grid">
                <div className="config-card">
                  <label className="config-label">
                    <span>Minimum Latency:</span>
                    <strong>{apiConfig.minDelay} ms</strong>
                  </label>
                  <input
                    type="range"
                    min="100"
                    max="3000"
                    step="100"
                    className="config-slider"
                    value={apiConfig.minDelay}
                    onChange={(e) =>
                      onUpdateApiConfig({ minDelay: Number(e.target.value) })
                    }
                  />
                </div>

                <div className="config-card">
                  <label className="config-label">
                    <span>Maximum Latency:</span>
                    <strong>{apiConfig.maxDelay} ms</strong>
                  </label>
                  <input
                    type="range"
                    min="500"
                    max="5000"
                    step="100"
                    className="config-slider"
                    value={apiConfig.maxDelay}
                    onChange={(e) =>
                      onUpdateApiConfig({ maxDelay: Number(e.target.value) })
                    }
                  />
                </div>

                <div className="config-card">
                  <label className="config-label">
                    <span>Simulated Server Error Probability:</span>
                    <strong>{Math.round(apiConfig.errorChance * 100)}%</strong>
                  </label>
                  <input
                    type="range"
                    min="0"
                    max="0.5"
                    step="0.05"
                    className="config-slider"
                    value={apiConfig.errorChance}
                    onChange={(e) =>
                      onUpdateApiConfig({ errorChance: Number(e.target.value) })
                    }
                  />
                  <div className="slider-hints">
                    <span>0% (Nominal)</span>
                    <span>25% (Test Auto-Retry)</span>
                    <span>50% (High Chaos)</span>
                  </div>
                </div>
              </div>

              <div className="reset-db-box">
                <div>
                  <h5>Restore Original Sample Database</h5>
                  <p>Dispatches <code>resetAssetsDatabase</code> thunk to restore the 12 seed assets and refresh active Redux slices.</p>
                </div>
                <button
                  type="button"
                  className="btn btn-secondary"
                  onClick={onResetDatabase}
                >
                  <RefreshIcon className="btn-icon" />
                  <span>Reset Database to Default</span>
                </button>
              </div>
            </div>
          )}

          {/* TAB 5: PWA & SERVICE WORKER */}
          {activeTab === "pwa-sw" && (
            <div className="defense-section">
              <div className="defense-callout">
                <h4>Service Worker Lifecycle &amp; Runtime Caching</h4>
                <p>
                  Connectivity: <strong>{isOnline ? "ONLINE" : "OFFLINE"}</strong> · SW State:{" "}
                  <strong>{swState.toUpperCase()}</strong>
                  {swVersion ? ` · Version: ${swVersion}` : ""}
                  {swStatus?.precacheSize ? ` · Precached Files: ${swStatus.precacheSize}` : ""}
                </p>
                <ul>
                  <li><strong>Cache-First:</strong> Static assets (images, icons, fonts) cached in <code>aegis-core-static-v1</code> (max 80 entries, 30d TTL).</li>
                  <li><strong>Network-First:</strong> Public API list &amp; detail requests cached in <code>aegis-core-api-v1</code> (4s timeout, max 60 entries, 7d TTL).</li>
                  <li><strong>Excluded:</strong> Firebase Auth, OAuth tokens, and <code>no-store</code> responses are never cached.</li>
                </ul>
              </div>

              <div className="logs-header-bar">
                <h5>Service Worker Cache Buckets ({swCaches.length})</h5>
                <div className="pwa-lab-actions">
                  <button type="button" className="btn btn-sm btn-secondary" onClick={refreshSwStatus}>
                    <RefreshIcon />
                    <span>Refresh</span>
                  </button>
                  <button type="button" className="btn btn-sm btn-secondary" onClick={checkForUpdate}>
                    <span>Check Update</span>
                  </button>
                  <button
                    type="button"
                    className="btn btn-sm btn-primary"
                    onClick={() => {
                      simulateUpdateBanner();
                      onClose();
                    }}
                  >
                    <span>Simulate Update Banner</span>
                  </button>
                </div>
              </div>

              <div className="logs-table-container">
                {swCaches.length === 0 ? (
                  <div className="empty-logs">No Service Worker caches active in this environment yet.</div>
                ) : (
                  <table className="logs-table">
                    <thead>
                      <tr>
                        <th>Cache Bucket</th>
                        <th>Entries</th>
                      </tr>
                    </thead>
                    <tbody>
                      {swCaches.map((c) => (
                        <tr key={c.name}>
                          <td className="log-op"><code>{c.name}</code></td>
                          <td>{c.entries}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                )}
              </div>
            </div>
          )}
        </div>

        <div className="modal-footer">
          <button type="button" className="btn btn-secondary" onClick={onClose}>
            Close Inspector
          </button>
        </div>
      </div>
    </div>
  );
}
