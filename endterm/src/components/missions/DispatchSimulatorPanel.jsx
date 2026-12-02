import { Bookmark, CheckCircle2, Cpu, Play, Sparkles, Zap } from 'lucide-react';
import { useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { calculateDispatchProjection } from '../../services/dispatchSimulatorService.js';
import { InlineAlert } from '../common/FeedbackStates.jsx';
import { StatusBadge } from '../common/StatusBadge.jsx';

export function DispatchSimulatorPanel({
  missions,
  robots,
  preselectedMissionId = '',
  preselectedRobotId = null,
  simulationStatus,
  simulationError,
  latestReport,
  onRunSimulation,
  isDispatchSaved,
  onToggleSaveDispatch,
}) {
  const [selectedMissionId, setSelectedMissionId] = useState('');
  const [selectedRobotIds, setSelectedRobotIds] = useState([]);
  const [strategyMode, setStrategyMode] = useState('Balanced');
  const [sectorMatchOnly, setSectorMatchOnly] = useState(false);

  useEffect(() => {
    if (preselectedMissionId && missions.some((m) => m.id === preselectedMissionId)) {
      setSelectedMissionId(preselectedMissionId);
    } else if (!selectedMissionId && missions.length > 0) {
      const candidate = missions.find((m) => m.status === 'Ready') || missions[0];
      setSelectedMissionId(candidate.id);
    }
  }, [missions, preselectedMissionId, selectedMissionId]);

  useEffect(() => {
    if (preselectedRobotId) {
      const numeric = Number(preselectedRobotId);
      if (Number.isInteger(numeric) && numeric > 0) {
        setSelectedRobotIds((prev) => (prev.includes(numeric) ? prev : [numeric, ...prev].slice(0, 4)));
      }
    }
  }, [preselectedRobotId]);

  const activeMission = useMemo(
    () => missions.find((m) => m.id === selectedMissionId) || null,
    [missions, selectedMissionId]
  );

  const eligibleRobots = useMemo(() => {
    return robots
      .filter((r) => r.status !== 'Maintenance' && r.battery >= 25)
      .filter((r) => (!sectorMatchOnly || !activeMission ? true : r.sector === activeMission.sector))
      .slice(0, 36);
  }, [robots, sectorMatchOnly, activeMission]);

  const selectedRobots = useMemo(
    () => selectedRobotIds.map((id) => robots.find((r) => r.id === id)).filter(Boolean),
    [selectedRobotIds, robots]
  );

  const projection = useMemo(
    () => calculateDispatchProjection(activeMission, selectedRobots, strategyMode),
    [activeMission, selectedRobots, strategyMode]
  );

  const handleToggleRobot = (robotId) => {
    setSelectedRobotIds((prev) => {
      if (prev.includes(robotId)) {
        return prev.filter((id) => id !== robotId);
      }
      if (prev.length >= 4) return prev;
      return [...prev, robotId];
    });
  };

  const handleAutoRecommendSquad = () => {
    if (!activeMission) return;
    const ranked = [...robots]
      .filter((r) => r.status !== 'Maintenance' && r.battery >= 45)
      .sort((a, b) => {
        const aSame = a.sector === activeMission.sector ? 20 : 0;
        const bSame = b.sector === activeMission.sector ? 20 : 0;
        return bSame + b.reliability + b.battery * 0.2 - (aSame + a.reliability + a.battery * 0.2);
      });

    const squad = [];
    let payloadAcc = 0;
    for (const unit of ranked) {
      if (squad.length >= 3) break;
      squad.push(unit.id);
      payloadAcc += unit.maxPayloadKg;
      if (payloadAcc >= activeMission.requiredPayloadKg && squad.length >= 2) break;
    }
    setSelectedRobotIds(squad);
  };

  const handleLaunch = async () => {
    if (!activeMission || !projection.isReady) return;
    await onRunSimulation({
      missionId: activeMission.id,
      robotIds: selectedRobotIds,
      strategyMode,
    });
  };

  return (
    <section className="card" style={{ borderColor: 'rgba(6, 182, 212, 0.35)' }}>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', gap: '0.75rem', flexWrap: 'wrap', marginBottom: '1rem' }}>
        <div>
          <span className="eyebrow" style={{ color: '#67e8f9' }}>
            <Zap size={14} /> Custom Business Feature · Multi-Entity Operation
          </span>
          <h2 style={{ margin: 0, fontSize: '1.25rem' }}>Mission Dispatch &amp; Telemetry Outcome Simulator</h2>
          <p style={{ margin: '0.25rem 0 0', fontSize: '0.86rem', color: 'var(--text-secondary)' }}>
            Assigns 1–4 autonomous units to a mission, simulates terrain &amp; payload physics, and persistently mutates robot battery, wear, sector location, and mission outcome status.
          </p>
        </div>
        <button type="button" className="btn btn-outline btn-sm" onClick={handleAutoRecommendSquad}>
          <Sparkles size={14} />
          Auto-Assemble Optimal Squad
        </button>
      </div>

      {simulationError && <InlineAlert tone="error" message={simulationError} />}

      <div className="form-grid" style={{ marginBottom: '1rem' }}>
        <div className="field-group">
          <label className="field-label" htmlFor="sim-mission">1. Target Field Mission</label>
          <select
            id="sim-mission"
            className="select"
            value={selectedMissionId}
            onChange={(e) => setSelectedMissionId(e.target.value)}
          >
            {missions.map((m) => (
              <option key={m.id} value={m.id}>
                {m.code} · {m.title} ({m.hazardLevel} · {m.requiredPayloadKg} kg)
              </option>
            ))}
          </select>
        </div>

        <div className="field-group">
          <label className="field-label" htmlFor="sim-strategy">2. Power &amp; Autonomy Profile</label>
          <select
            id="sim-strategy"
            className="select"
            value={strategyMode}
            onChange={(e) => setStrategyMode(e.target.value)}
          >
            <option value="Conservative">Conservative (Lower Battery Drain, +Safety)</option>
            <option value="Balanced">Balanced Standard Telemetry</option>
            <option value="Overclock">Overclock Thrusters (+Speed, Higher Chassis Wear)</option>
          </select>
        </div>
      </div>

      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '0.55rem', flexWrap: 'wrap', gap: '0.5rem' }}>
        <span className="field-label">
          3. Select Robotic Squad ({selectedRobotIds.length}/4 units selected)
        </span>
        <label style={{ fontSize: '0.8rem', color: 'var(--text-secondary)', display: 'inline-flex', alignItems: 'center', gap: '0.4rem', cursor: 'pointer' }}>
          <input
            type="checkbox"
            checked={sectorMatchOnly}
            onChange={(e) => setSectorMatchOnly(e.target.checked)}
          />
          Only show units already stationed in {activeMission?.sector || 'target sector'}
        </label>
      </div>

      <div
        style={{
          display: 'grid',
          gridTemplateColumns: 'repeat(auto-fill, minmax(220px, 1fr))',
          gap: '0.55rem',
          maxHeight: '230px',
          overflowY: 'auto',
          padding: '0.6rem',
          background: 'var(--bg-base)',
          borderRadius: '10px',
          border: '1px solid var(--border-subtle)',
          marginBottom: '1rem',
        }}
      >
        {eligibleRobots.map((robot) => {
          const checked = selectedRobotIds.includes(robot.id);
          return (
            <button
              key={robot.id}
              type="button"
              onClick={() => handleToggleRobot(robot.id)}
              style={{
                textAlign: 'left',
                padding: '0.55rem 0.7rem',
                borderRadius: '8px',
                border: checked
                  ? '1px solid var(--accent-emerald)'
                  : '1px solid var(--border-subtle)',
                background: checked ? 'rgba(16, 185, 129, 0.14)' : 'var(--bg-surface)',
                display: 'grid',
                gap: '0.2rem',
              }}
            >
              <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '0.8rem', fontWeight: 600 }}>
                <span>{robot.serialCode}</span>
                <span style={{ color: '#34d399' }}>{robot.battery}% bat</span>
              </div>
              <div style={{ fontSize: '0.78rem', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                {robot.callsign}
              </div>
              <div style={{ fontSize: '0.72rem', color: 'var(--text-muted)' }}>
                {robot.maxPayloadKg} kg · {robot.sector}
              </div>
            </button>
          );
        })}
      </div>

      {/* Live Pre-Flight Telemetry Projection */}
      <div
        style={{
          padding: '0.9rem 1rem',
          borderRadius: '10px',
          background: 'rgba(16, 185, 129, 0.07)',
          border: '1px solid rgba(16, 185, 129, 0.24)',
          display: 'flex',
          flexWrap: 'wrap',
          alignItems: 'center',
          justifyContent: 'space-between',
          gap: '1rem',
        }}
      >
        <div style={{ display: 'grid', gap: '0.2rem' }}>
          <div style={{ fontSize: '0.85rem', fontWeight: 600 }}>
            Projected Success Probability:{' '}
            <span style={{ fontFamily: 'var(--font-mono)', color: '#34d399', fontSize: '1.05rem' }}>
              {projection.projectedProbability}%
            </span>{' '}
            · Squad Payload:{' '}
            <span style={{ fontFamily: 'var(--font-mono)' }}>
              {projection.totalPayloadKg} / {activeMission?.requiredPayloadKg ?? 0} kg
            </span>{' '}
            · Est. Battery Drain: <span style={{ fontFamily: 'var(--font-mono)' }}>-{projection.estimatedBatteryDrain}%</span>
          </div>
          <span style={{ fontSize: '0.8rem', color: 'var(--text-secondary)' }}>
            {projection.reason}
          </span>
        </div>

        <button
          type="button"
          className="btn btn-primary"
          disabled={!projection.isReady || simulationStatus === 'loading'}
          onClick={handleLaunch}
        >
          <Play size={15} />
          {simulationStatus === 'loading' ? 'Simulating Sortie...' : 'Execute Mission Dispatch'}
        </button>
      </div>

      {/* Latest Simulation Telemetry Report */}
      {latestReport && (
        <div
          style={{
            marginTop: '1.1rem',
            padding: '1rem',
            borderRadius: '10px',
            background: 'var(--bg-base)',
            border: '1px solid rgba(6, 182, 212, 0.38)',
          }}
        >
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '0.6rem', marginBottom: '0.65rem' }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', flexWrap: 'wrap' }}>
              <CheckCircle2 size={18} style={{ color: '#34d399' }} />
              <strong>Telemetry Outcome {latestReport.id}:</strong>
              <StatusBadge value={latestReport.verdict} />
              <span className="badge badge-cyan">Score {latestReport.outcomeScore}/100</span>
            </div>

            {onToggleSaveDispatch && (
              <button
                type="button"
                className="btn btn-secondary btn-sm"
                onClick={() => onToggleSaveDispatch(latestReport.id, latestReport.missionTitle)}
              >
                <Bookmark
                  size={14}
                  fill={isDispatchSaved?.(latestReport.id) ? 'currentColor' : 'none'}
                />
                {isDispatchSaved?.(latestReport.id) ? 'Saved to Profile' : 'Bookmark Report'}
              </button>
            )}
          </div>

          <ul style={{ margin: '0 0 0.65rem', paddingLeft: '1.2rem', fontSize: '0.84rem', color: 'var(--text-secondary)', display: 'grid', gap: '0.3rem' }}>
            {latestReport.phases.map((phase, i) => (
              <li key={i}>{phase}</li>
            ))}
          </ul>

          <div style={{ display: 'flex', gap: '0.5rem', flexWrap: 'wrap', alignItems: 'center', fontSize: '0.78rem' }}>
            <Cpu size={14} style={{ color: '#34d399' }} />
            <span style={{ color: 'var(--text-muted)' }}>Updated Units:</span>
            {latestReport.robotIds.map((id, idx) => (
              <Link key={id} to={`/items/${id}`} className="badge badge-slate">
                {latestReport.robotCallsigns[idx] || `Unit #${id}`} ↗
              </Link>
            ))}
          </div>
        </div>
      )}
    </section>
  );
}
