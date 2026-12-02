import {
  Bookmark,
  Edit3,
  Plus,
  RotateCcw,
  Trash2,
} from 'lucide-react';
import { useMemo, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import {
  EmptyState,
  ErrorBanner,
  InlineAlert,
  PageLoader,
} from '../components/common/FeedbackStates.jsx';
import { StatusBadge } from '../components/common/StatusBadge.jsx';
import { DispatchSimulatorPanel } from '../components/missions/DispatchSimulatorPanel.jsx';
import { MissionFormModal } from '../components/missions/MissionFormModal.jsx';
import { useMissionsManager } from '../hooks/useMissionsManager.js';
import { usePersonalProfile } from '../hooks/usePersonalProfile.js';
import { HAZARD_LEVELS, MISSION_STATUSES } from '../models/schemas.js';

export default function MissionsPage() {
  const [searchParams] = useSearchParams();
  const preselectedMissionId = searchParams.get('missionId') || '';
  const preselectedRobotId = searchParams.get('robotId') || null;

  const {
    missions,
    dispatches,
    allRobots,
    loading,
    error,
    mutationStatus,
    mutationError,
    mutationSuccessMessage,
    simulationStatus,
    simulationError,
    latestDispatchReport,
    reloadAll,
    createMission,
    updateMission,
    deleteMission,
    resetMissions,
    executeSimulation,
    clearFeedback,
  } = useMissionsManager();

  const { isDispatchSaved, toggleSavedDispatch } = usePersonalProfile();

  const [statusFilter, setStatusFilter] = useState('All');
  const [hazardFilter, setHazardFilter] = useState('All');
  const [searchText, setSearchText] = useState('');
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [editingMission, setEditingMission] = useState(null);
  const [confirmDeleteId, setConfirmDeleteId] = useState(null);

  const filteredMissions = useMemo(() => {
    return missions.filter((m) => {
      if (statusFilter !== 'All' && m.status !== statusFilter) return false;
      if (hazardFilter !== 'All' && m.hazardLevel !== hazardFilter) return false;
      if (searchText.trim()) {
        const needle = searchText.toLowerCase();
        return (
          m.title.toLowerCase().includes(needle) ||
          m.code.toLowerCase().includes(needle) ||
          m.sector.toLowerCase().includes(needle) ||
          m.objectiveType.toLowerCase().includes(needle)
        );
      }
      return true;
    });
  }, [missions, statusFilter, hazardFilter, searchText]);

  const handleOpenCreate = () => {
    setEditingMission(null);
    setIsModalOpen(true);
  };

  const handleOpenEdit = (mission) => {
    setEditingMission(mission);
    setIsModalOpen(true);
  };

  const handleModalSubmit = async (formData) => {
    if (editingMission) {
      await updateMission(editingMission.id, formData);
    } else {
      await createMission(formData);
    }
    setIsModalOpen(false);
    setEditingMission(null);
  };

  const handleConfirmDelete = async (missionId) => {
    await deleteMission(missionId);
    setConfirmDeleteId(null);
  };

  if (loading && missions.length === 0) {
    return <PageLoader message="Loading field missions & simulation engine..." />;
  }

  return (
    <div style={{ display: 'grid', gap: '1.5rem' }}>
      <header className="page-header" style={{ marginBottom: 0 }}>
        <div>
          <span className="eyebrow">Secondary Entity CRUD + Custom Business Operation</span>
          <h1 className="page-title">Field Missions &amp; Dispatch Simulator</h1>
          <p className="page-subtitle">
            Create, update, and delete persistent field missions, then assign robotic squads to simulate real-time mission outcomes.
          </p>
        </div>

        <div style={{ display: 'flex', gap: '0.6rem', flexWrap: 'wrap' }}>
          <button type="button" className="btn btn-secondary btn-sm" onClick={resetMissions}>
            <RotateCcw size={14} />
            Restore Seed Missions
          </button>
          <button type="button" className="btn btn-primary" onClick={handleOpenCreate}>
            <Plus size={16} />
            New Field Mission
          </button>
        </div>
      </header>

      {mutationSuccessMessage && (
        <InlineAlert
          tone="success"
          message={mutationSuccessMessage}
          onDismiss={clearFeedback}
        />
      )}
      {mutationError && (
        <InlineAlert tone="error" message={mutationError} onDismiss={clearFeedback} />
      )}
      {error && <ErrorBanner message={error} onRetry={reloadAll} />}

      {/* Custom Business Feature: Mission Dispatch & Telemetry Simulator */}
      <DispatchSimulatorPanel
        missions={missions}
        robots={allRobots}
        preselectedMissionId={preselectedMissionId}
        preselectedRobotId={preselectedRobotId}
        simulationStatus={simulationStatus}
        simulationError={simulationError}
        latestReport={latestDispatchReport}
        onRunSimulation={executeSimulation}
        isDispatchSaved={isDispatchSaved}
        onToggleSaveDispatch={toggleSavedDispatch}
      />

      {/* Secondary Entity Full CRUD Registry */}
      <section className="card">
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: '0.75rem', flexWrap: 'wrap', marginBottom: '1rem' }}>
          <div>
            <span className="eyebrow">Persistent Secondary Entity</span>
            <h2 style={{ margin: 0, fontSize: '1.2rem' }}>
              Field Missions Registry ({filteredMissions.length} / {missions.length})
            </h2>
          </div>

          <div style={{ display: 'flex', gap: '0.6rem', flexWrap: 'wrap' }}>
            <input
              type="search"
              className="input"
              style={{ width: '220px' }}
              placeholder="Filter missions..."
              value={searchText}
              onChange={(e) => setSearchText(e.target.value)}
              aria-label="Search missions"
            />
            <select
              className="select"
              style={{ width: 'auto' }}
              value={statusFilter}
              onChange={(e) => setStatusFilter(e.target.value)}
              aria-label="Filter by mission status"
            >
              <option value="All">All Statuses</option>
              {MISSION_STATUSES.map((s) => (
                <option key={s} value={s}>{s}</option>
              ))}
            </select>
            <select
              className="select"
              style={{ width: 'auto' }}
              value={hazardFilter}
              onChange={(e) => setHazardFilter(e.target.value)}
              aria-label="Filter by hazard level"
            >
              <option value="All">All Hazards</option>
              {HAZARD_LEVELS.map((h) => (
                <option key={h} value={h}>{h}</option>
              ))}
            </select>
          </div>
        </div>

        {filteredMissions.length === 0 ? (
          <EmptyState
            title="No Matching Field Missions"
            description="Create a new mission or clear mission filters."
            actionLabel="Create Field Mission"
            onAction={handleOpenCreate}
          />
        ) : (
          <div style={{ display: 'grid', gap: '0.8rem' }}>
            {filteredMissions.map((mission) => (
              <article
                key={mission.id}
                style={{
                  padding: '1rem 1.1rem',
                  borderRadius: '10px',
                  background: 'var(--bg-base)',
                  border: '1px solid var(--border-subtle)',
                  display: 'grid',
                  gap: '0.55rem',
                }}
              >
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', flexWrap: 'wrap', gap: '0.75rem' }}>
                  <div>
                    <div style={{ display: 'flex', alignItems: 'center', gap: '0.45rem', flexWrap: 'wrap', marginBottom: '0.2rem' }}>
                      <span style={{ fontFamily: 'var(--font-mono)', fontSize: '0.8rem', color: '#34d399', fontWeight: 700 }}>
                        {mission.code}
                      </span>
                      <StatusBadge value={mission.status} />
                      <StatusBadge value={mission.hazardLevel} prefix="Hazard" />
                      <StatusBadge value={mission.priority} prefix="Priority" />
                      {typeof mission.outcomeScore === 'number' && (
                        <span className="badge badge-cyan">Outcome {mission.outcomeScore}/100</span>
                      )}
                    </div>
                    <h3 style={{ margin: 0, fontSize: '1.05rem' }}>{mission.title}</h3>
                  </div>

                  <div style={{ display: 'flex', gap: '0.45rem', alignItems: 'center', flexWrap: 'wrap' }}>
                    <select
                      className="select"
                      style={{ width: 'auto', padding: '0.28rem 0.5rem', fontSize: '0.78rem' }}
                      value={mission.status}
                      onChange={(e) => updateMission(mission.id, { status: e.target.value })}
                      aria-label={`Change status for ${mission.code}`}
                    >
                      {MISSION_STATUSES.map((s) => (
                        <option key={s} value={s}>{s}</option>
                      ))}
                    </select>

                    <button
                      type="button"
                      className="btn btn-secondary btn-sm"
                      onClick={() => handleOpenEdit(mission)}
                    >
                      <Edit3 size={13} /> Edit
                    </button>

                    {confirmDeleteId === mission.id ? (
                      <>
                        <button
                          type="button"
                          className="btn btn-danger btn-sm"
                          disabled={mutationStatus === 'loading'}
                          onClick={() => handleConfirmDelete(mission.id)}
                        >
                          Confirm Delete
                        </button>
                        <button
                          type="button"
                          className="btn btn-secondary btn-sm"
                          onClick={() => setConfirmDeleteId(null)}
                        >
                          Cancel
                        </button>
                      </>
                    ) : (
                      <button
                        type="button"
                        className="btn btn-danger btn-sm"
                        onClick={() => setConfirmDeleteId(mission.id)}
                      >
                        <Trash2 size={13} /> Delete
                      </button>
                    )}
                  </div>
                </div>

                <p style={{ margin: 0, fontSize: '0.86rem', color: 'var(--text-secondary)' }}>
                  {mission.briefing}
                </p>

                <div style={{ display: 'flex', justifyContent: 'space-between', flexWrap: 'wrap', gap: '0.6rem', fontSize: '0.79rem', color: 'var(--text-muted)' }}>
                  <span>
                    Sector: <strong style={{ color: 'var(--text-primary)' }}>{mission.sector}</strong> · Objective:{' '}
                    <strong>{mission.objectiveType}</strong> · Payload: <strong>{mission.requiredPayloadKg} kg</strong> · Duration:{' '}
                    <strong>{mission.estimatedDurationHrs}h</strong> · Min Autonomy: <strong>{mission.minAutonomyTier}</strong>
                  </span>

                  <span>
                    Assigned Units:{' '}
                    {mission.assignedRobotIds?.length > 0
                      ? mission.assignedRobotIds.map((rid) => (
                          <Link
                            key={rid}
                            to={`/items/${rid}`}
                            style={{ color: '#34d399', marginRight: '0.4rem', fontFamily: 'var(--font-mono)' }}
                          >
                            AST-{String(rid).padStart(3, '0')}
                          </Link>
                        ))
                      : 'Unassigned'}
                  </span>
                </div>

                {mission.lastOutcomeSummary && (
                  <div style={{ fontSize: '0.8rem', color: '#67e8f9' }}>
                    Latest Telemetry Outcome: {mission.lastOutcomeSummary}
                  </div>
                )}
              </article>
            ))}
          </div>
        )}
      </section>

      {/* Historical Dispatch Simulation Reports */}
      <section className="card">
        <span className="eyebrow">Third API Resource · Simulation Audit Log</span>
        <h2 style={{ margin: '0 0 0.85rem', fontSize: '1.15rem' }}>
          Executed Sortie Telemetry Reports ({dispatches.length})
        </h2>

        <div style={{ display: 'grid', gap: '0.65rem' }}>
          {dispatches.slice(0, 8).map((report) => {
            const saved = isDispatchSaved(report.id);
            return (
              <div
                key={report.id}
                style={{
                  padding: '0.8rem 1rem',
                  borderRadius: '8px',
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
                    <strong style={{ fontFamily: 'var(--font-mono)', fontSize: '0.8rem', color: '#67e8f9' }}>
                      {report.id}
                    </strong>
                    <strong>{report.missionTitle}</strong>
                    <StatusBadge value={report.verdict} />
                    <span className="badge badge-emerald">{report.outcomeScore}/100</span>
                  </div>
                  <div style={{ fontSize: '0.78rem', color: 'var(--text-secondary)', marginTop: '0.2rem' }}>
                    {report.sector} · Battery Δ -{report.avgBatteryDrain}% · Wear -{report.avgIntegrityWear}% · Executed by {report.executedBy}
                  </div>
                </div>

                <button
                  type="button"
                  className={`btn btn-sm ${saved ? 'btn-primary' : 'btn-secondary'}`}
                  onClick={() => toggleSavedDispatch(report.id, report.missionTitle)}
                >
                  <Bookmark size={13} fill={saved ? 'currentColor' : 'none'} />
                  {saved ? 'Bookmarked' : 'Save to Profile'}
                </button>
              </div>
            );
          })}
        </div>
      </section>

      <MissionFormModal
        isOpen={isModalOpen}
        initialMission={editingMission}
        isSubmitting={mutationStatus === 'loading'}
        onClose={() => {
          setIsModalOpen(false);
          setEditingMission(null);
        }}
        onSubmit={handleModalSubmit}
      />
    </div>
  );
}
