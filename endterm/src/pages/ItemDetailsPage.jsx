import {
  ArrowLeft,
  BatteryCharging,
  Cpu,
  FileText,
  Gauge,
  MapPin,
  Radio,
  Rocket,
  Shield,
  Star,
  Trash2,
  Wrench,
} from 'lucide-react';
import { useEffect, useMemo, useState } from 'react';
import { useDispatch, useSelector } from 'react-redux';
import { Link, useParams } from 'react-router-dom';
import {
  ErrorBanner,
  InlineAlert,
  PageLoader,
} from '../components/common/FeedbackStates.jsx';
import { StatusBadge } from '../components/common/StatusBadge.jsx';
import {
  fetchMissionsThunk,
  makeSelectMissionsForRobot,
} from '../features/missions/missionsSlice.js';
import { serviceRobotUnitThunk } from '../features/robots/robotsSlice.js';
import { useAsyncQuery } from '../hooks/useAsyncQuery.js';
import { usePersonalProfile } from '../hooks/usePersonalProfile.js';
import { fetchRobotDetailsById } from '../services/robotsService.js';
import OfflinePage from './OfflinePage.jsx';

export default function ItemDetailsPage() {
  const { id } = useParams();
  const dispatch = useDispatch();

  // Separate single-item API request (`GET api/robots/:id.json`) via custom data-fetching hook
  const {
    data: robot,
    setData: setRobot,
    loading,
    error,
    errorCode,
    isNotFound,
    source,
    refetch,
  } = useAsyncQuery(({ signal }) => fetchRobotDetailsById(id, { signal }), [id]);

  const missionsStatus = useSelector((state) => state.missions.status);
  const selectRobotMissions = useMemo(() => makeSelectMissionsForRobot(), []);
  const assignedMissions = useSelector((state) => selectRobotMissions(state, id));
  const isServicing = useSelector((state) => Boolean(state.robots.servicingById[Number(id)]));

  const {
    isRobotFavorite,
    toggleFavoriteRobot,
    getNoteForRobot,
    saveOperatorNote,
    deleteOperatorNote,
  } = usePersonalProfile();

  const existingNote = getNoteForRobot(id);
  const [noteTitle, setNoteTitle] = useState('');
  const [noteContent, setNoteContent] = useState('');
  const [notePriority, setNotePriority] = useState('Normal');
  const [noteFeedback, setNoteFeedback] = useState(null);
  const [serviceSuccess, setServiceSuccess] = useState(null);

  useEffect(() => {
    if (missionsStatus === 'idle') {
      dispatch(fetchMissionsThunk());
    }
  }, [dispatch, missionsStatus]);

  useEffect(() => {
    if (existingNote) {
      setNoteTitle(existingNote.title || '');
      setNoteContent(existingNote.content || '');
      setNotePriority(existingNote.priority || 'Normal');
    } else {
      setNoteTitle('');
      setNoteContent('');
      setNotePriority('Normal');
    }
  }, [existingNote, id]);

  const handleDepotService = async () => {
    if (!robot) return;
    const updated = await dispatch(serviceRobotUnitThunk(robot.id)).unwrap();
    setRobot(updated);
    setServiceSuccess(
      `${updated.callsign} recharged to 100% battery and recalibrated (${updated.integrity}% structural integrity).`
    );
  };

  const handleSaveNote = async (e) => {
    e.preventDefault();
    if (!robot) return;
    try {
      await saveOperatorNote({
        robotId: robot.id,
        title: noteTitle || `Inspection Note · ${robot.serialCode}`,
        content: noteContent,
        priority: notePriority,
        robotLabel: `${robot.callsign} (${robot.serialCode})`,
      });
      setNoteFeedback({ tone: 'success', text: 'Personal operator field note saved.' });
    } catch (err) {
      setNoteFeedback({ tone: 'error', text: err.message || 'Unable to save note.' });
    }
  };

  const handleRemoveNote = async () => {
    if (!robot) return;
    await deleteOperatorNote(robot.id, `${robot.callsign} (${robot.serialCode})`);
    setNoteTitle('');
    setNoteContent('');
    setNoteFeedback({ tone: 'info', text: 'Field note deleted.' });
  };

  if (loading) {
    return <PageLoader message={`Fetching telemetry dossier for unit #${id}...`} />;
  }

  if (isNotFound) {
    return (
      <div className="card" style={{ textAlign: 'center', padding: '3rem 1.5rem', maxWidth: '580px', margin: '2rem auto' }}>
        <span className="badge badge-rose" style={{ marginBottom: '0.75rem' }}>404 · Invalid or Unknown Unit ID</span>
        <h1 style={{ margin: '0 0 0.5rem', fontSize: '1.5rem' }}>Robotic Unit &ldquo;{id}&rdquo; Not Found</h1>
        <p style={{ margin: '0 auto 1.4rem', color: 'var(--text-secondary)', maxWidth: '46ch' }}>
          {error || 'No autonomous unit matches this identifier in the AstraOps registry (valid range: 1–120).'}
        </p>
        <Link to="/items" className="btn btn-primary">
          <ArrowLeft size={15} /> Back to Fleet Registry
        </Link>
      </div>
    );
  }

  if (errorCode === 'OFFLINE_UNCACHED' || errorCode === 'NETWORK_ERROR') {
    return <OfflinePage />;
  }

  if (error || !robot) {
    return (
      <div style={{ display: 'grid', gap: '1rem' }}>
        <Link to="/items" className="btn btn-secondary btn-sm" style={{ width: 'fit-content' }}>
          <ArrowLeft size={14} /> Back to Registry
        </Link>
        <ErrorBanner title="Failed to Load Unit Specification" message={error} onRetry={refetch} />
      </div>
    );
  }

  const fav = isRobotFavorite(robot.id);

  return (
    <div style={{ display: 'grid', gap: '1.4rem' }}>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '0.75rem' }}>
        <Link to="/items" className="btn btn-secondary btn-sm">
          <ArrowLeft size={14} /> Back to Fleet Registry
        </Link>
        <span className="badge badge-cyan">
          Endpoint: api/robots/{robot.id}.json ({source === 'sw-cache' ? 'Offline SW Cache' : 'Live Network'})
        </span>
      </div>

      {serviceSuccess && (
        <InlineAlert tone="success" message={serviceSuccess} onDismiss={() => setServiceSuccess(null)} />
      )}

      {/* Primary Header Card */}
      <section className="card" style={{ borderColor: 'rgba(52, 211, 153, 0.32)' }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', flexWrap: 'wrap', gap: '1rem' }}>
          <div>
            <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', flexWrap: 'wrap', marginBottom: '0.45rem' }}>
              <span className="badge badge-slate" style={{ fontFamily: 'var(--font-mono)' }}>{robot.serialCode}</span>
              <StatusBadge value={robot.status} />
              <StatusBadge value={robot.autonomyTier} />
            </div>
            <h1 style={{ margin: '0 0 0.35rem', fontSize: 'clamp(1.45rem, 2.5vw, 2rem)' }}>
              {robot.callsign}
            </h1>
            <p style={{ margin: 0, color: 'var(--text-secondary)', maxWidth: '72ch' }}>
              {robot.summary}
            </p>
          </div>

          <div style={{ display: 'flex', gap: '0.55rem', flexWrap: 'wrap' }}>
            <button
              type="button"
              className={`btn ${fav ? 'btn-primary' : 'btn-secondary'}`}
              onClick={() => toggleFavoriteRobot(robot.id, robot.callsign)}
            >
              <Star size={15} fill={fav ? 'currentColor' : 'none'} />
              {fav ? 'Pinned to Watchlist' : 'Add to Watchlist'}
            </button>
            <button
              type="button"
              className="btn btn-outline"
              disabled={isServicing}
              onClick={handleDepotService}
            >
              <Wrench size={15} />
              {isServicing ? 'Calibrating...' : 'Depot Recharge & Calibrate'}
            </button>
            <Link to={`/missions?robotId=${robot.id}`} className="btn btn-primary">
              <Rocket size={15} />
              Assign to Mission
            </Link>
          </div>
        </div>

        {/* 12+ Meaningful Engineering Specification Fields */}
        <div
          style={{
            marginTop: '1.4rem',
            paddingTop: '1.2rem',
            borderTop: '1px solid var(--border-subtle)',
            display: 'grid',
            gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))',
            gap: '0.9rem',
          }}
        >
          {[
            ['1. Manufacturer', robot.manufacturer],
            ['2. Chassis Architecture', robot.chassis],
            ['3. Deployment Sector', robot.sector],
            ['4. Telemetry Coordinates', robot.coordinates],
            ['5. Primary Power Core', robot.powerSource],
            ['6. Battery Charge Reserve', `${robot.battery}%`],
            ['7. Structural Integrity', `${robot.integrity}%`],
            ['8. Historical Reliability', `${robot.reliability}%`],
            ['9. Max Rated Payload', `${robot.maxPayloadKg} kg`],
            ['10. Cumulative Operating Time', `${robot.operatingHours.toLocaleString()} hrs`],
            ['11. Completed Sorties', `${robot.completedMissions} missions`],
            ['12. Firmware Build', robot.firmwareVersion],
            ['13. Comms Transceiver', robot.commsProtocol],
            ['14. Last Calibration Date', robot.lastCalibration],
          ].map(([label, val]) => (
            <div
              key={label}
              style={{
                padding: '0.7rem 0.85rem',
                borderRadius: '8px',
                background: 'var(--bg-base)',
                border: '1px solid var(--border-subtle)',
              }}
            >
              <div style={{ fontSize: '0.74rem', color: 'var(--text-muted)', marginBottom: '0.15rem' }}>{label}</div>
              <div style={{ fontSize: '0.9rem', fontWeight: 600 }}>{val}</div>
            </div>
          ))}
        </div>
      </section>

      <div className="split-grid">
        {/* Hardware Subsystems & Telemetry Log */}
        <div style={{ display: 'grid', gap: '1.2rem' }}>
          <section className="card">
            <h2 style={{ margin: '0 0 0.75rem', fontSize: '1.1rem', display: 'flex', alignItems: 'center', gap: '0.45rem' }}>
              <Cpu size={18} style={{ color: '#34d399' }} /> Sensor Suite &amp; Actuator Matrix
            </h2>
            <p style={{ margin: '0 0 0.75rem', fontSize: '0.88rem', color: 'var(--text-secondary)' }}>
              <strong>Locomotion &amp; Manipulators:</strong> {robot.actuatorMatrix}
            </p>
            <div style={{ display: 'flex', flexWrap: 'wrap', gap: '0.45rem' }}>
              {(robot.sensorSuite || []).map((sensor) => (
                <span key={sensor} className="badge badge-emerald">
                  <Radio size={12} /> {sensor}
                </span>
              ))}
            </div>
          </section>

          <section className="card">
            <h2 style={{ margin: '0 0 0.75rem', fontSize: '1.1rem', display: 'flex', alignItems: 'center', gap: '0.45rem' }}>
              <Gauge size={18} style={{ color: '#38bdf8' }} /> Recent Telemetry &amp; Sortie Events
            </h2>
            <div style={{ display: 'grid', gap: '0.6rem' }}>
              {(robot.telemetryHistory || []).map((entry, idx) => (
                <div
                  key={`${entry.timestamp}-${idx}`}
                  style={{
                    padding: '0.65rem 0.85rem',
                    borderRadius: '8px',
                    background: 'var(--bg-base)',
                    border: '1px solid var(--border-subtle)',
                    fontSize: '0.84rem',
                  }}
                >
                  <div style={{ display: 'flex', justifyContent: 'space-between', color: 'var(--text-muted)', fontSize: '0.75rem', marginBottom: '0.2rem' }}>
                    <span>{new Date(entry.timestamp).toLocaleString()}</span>
                    <span style={{ fontFamily: 'var(--font-mono)' }}>
                      <BatteryCharging size={12} style={{ verticalAlign: 'middle' }} /> {entry.battery}% ·{' '}
                      <Shield size={12} style={{ verticalAlign: 'middle' }} /> {entry.integrity}%
                    </span>
                  </div>
                  <div>{entry.event}</div>
                </div>
              ))}
            </div>
          </section>

          <section className="card">
            <h2 style={{ margin: '0 0 0.75rem', fontSize: '1.1rem', display: 'flex', alignItems: 'center', gap: '0.45rem' }}>
              <MapPin size={18} style={{ color: '#fbbf24' }} /> Assigned Field Missions ({assignedMissions.length})
            </h2>
            {assignedMissions.length === 0 ? (
              <p style={{ margin: 0, fontSize: '0.86rem', color: 'var(--text-secondary)' }}>
                Not currently assigned to an active mission.{' '}
                <Link to={`/missions?robotId=${robot.id}`} style={{ color: '#34d399' }}>
                  Dispatch this unit →
                </Link>
              </p>
            ) : (
              <div style={{ display: 'grid', gap: '0.55rem' }}>
                {assignedMissions.map((m) => (
                  <Link
                    key={m.id}
                    to={`/missions?missionId=${m.id}`}
                    style={{
                      padding: '0.65rem 0.85rem',
                      borderRadius: '8px',
                      background: 'var(--bg-base)',
                      border: '1px solid var(--border-subtle)',
                      display: 'flex',
                      justifyContent: 'space-between',
                      alignItems: 'center',
                      gap: '0.5rem',
                    }}
                  >
                    <div>
                      <strong style={{ color: '#34d399', fontFamily: 'var(--font-mono)', fontSize: '0.8rem' }}>
                        {m.code}
                      </strong>{' '}
                      <strong style={{ fontSize: '0.88rem' }}>{m.title}</strong>
                    </div>
                    <StatusBadge value={m.status} />
                  </Link>
                ))}
              </div>
            )}
          </section>
        </div>

        {/* Personalized Operator Field Note Form */}
        <section className="card">
          <span className="eyebrow">
            <FileText size={13} /> Personalized Operator Record
          </span>
          <h2 style={{ margin: '0 0 0.35rem', fontSize: '1.15rem' }}>Personal Field Inspection Note</h2>
          <p style={{ margin: '0 0 0.9rem', fontSize: '0.84rem', color: 'var(--text-secondary)' }}>
            Stored privately under your user profile (Firestore + UID storage for signed-in operators, temporary session for guests).
          </p>

          {noteFeedback && (
            <InlineAlert
              tone={noteFeedback.tone}
              message={noteFeedback.text}
              onDismiss={() => setNoteFeedback(null)}
            />
          )}

          <form onSubmit={handleSaveNote} style={{ display: 'grid', gap: '0.8rem' }}>
            <div className="field-group">
              <label className="field-label" htmlFor="note-title">Note Title</label>
              <input
                id="note-title"
                className="input"
                placeholder={`Inspection log for ${robot.serialCode}`}
                value={noteTitle}
                onChange={(e) => setNoteTitle(e.target.value)}
              />
            </div>

            <div className="field-group">
              <label className="field-label" htmlFor="note-priority">Inspection Priority</label>
              <select
                id="note-priority"
                className="select"
                value={notePriority}
                onChange={(e) => setNotePriority(e.target.value)}
              >
                <option value="Normal">Normal Observation</option>
                <option value="Watch">Telemetry Watch</option>
                <option value="Urgent">Urgent Hardware Check</option>
              </select>
            </div>

            <div className="field-group">
              <label className="field-label" htmlFor="note-content">Engineering Notes *</label>
              <textarea
                id="note-content"
                rows={4}
                className="textarea"
                placeholder="Record actuator wear observations, sensor calibration offsets, or sortie readiness notes..."
                value={noteContent}
                onChange={(e) => setNoteContent(e.target.value)}
              />
            </div>

            <div style={{ display: 'flex', gap: '0.6rem', flexWrap: 'wrap' }}>
              <button type="submit" className="btn btn-primary btn-sm">
                {existingNote ? 'Update Field Note' : 'Save Field Note'}
              </button>
              {existingNote && (
                <button type="button" className="btn btn-danger btn-sm" onClick={handleRemoveNote}>
                  <Trash2 size={14} /> Remove Note
                </button>
              )}
            </div>
          </form>
        </section>
      </div>
    </div>
  );
}
