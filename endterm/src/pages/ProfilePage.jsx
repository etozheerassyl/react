import {
  Activity,
  Bookmark,
  FileText,
  LogOut,
  Plus,
  Settings,
  ShieldCheck,
  Star,
  Trash2,
} from 'lucide-react';
import { useEffect, useState } from 'react';
import { useDispatch } from 'react-redux';
import { Link, useNavigate } from 'react-router-dom';
import { InlineAlert } from '../components/common/FeedbackStates.jsx';
import { StatusBadge } from '../components/common/StatusBadge.jsx';
import { fetchMissionsThunk } from '../features/missions/missionsSlice.js';
import { fetchFleetSnapshotThunk } from '../features/robots/robotsSlice.js';
import { useMissionsManager } from '../hooks/useMissionsManager.js';
import { usePersonalProfile } from '../hooks/usePersonalProfile.js';
import { PAGE_SIZE_OPTIONS, SECTOR_OPTIONS } from '../models/schemas.js';
import { useAuth } from '../context/AuthContext.jsx';

export default function ProfilePage() {
  const dispatch = useDispatch();
  const navigate = useNavigate();
  const { logout } = useAuth();
  const { allRobots } = useMissionsManager();

  const {
    user,
    profile,
    favoriteRobots,
    operatorNotes,
    savedDispatches,
    feedbackMessage,
    profileError,
    toggleFavoriteRobot,
    saveOperatorNote,
    deleteOperatorNote,
    toggleSavedDispatch,
    updatePreferences,
    dismissProfileFeedback,
  } = usePersonalProfile();

  const [selectedNoteRobotId, setSelectedNoteRobotId] = useState(1);
  const [noteTitle, setNoteTitle] = useState('');
  const [noteContent, setNoteContent] = useState('');
  const [notePriority, setNotePriority] = useState('Normal');

  useEffect(() => {
    dispatch(fetchFleetSnapshotThunk());
    dispatch(fetchMissionsThunk());
  }, [dispatch]);

  const handleAddOrUpdateNote = async (e) => {
    e.preventDefault();
    const targetRobot = allRobots.find((r) => r.id === Number(selectedNoteRobotId));
    await saveOperatorNote({
      robotId: Number(selectedNoteRobotId),
      title: noteTitle || `Operator Note · AST-${String(selectedNoteRobotId).padStart(3, '0')}`,
      content: noteContent,
      priority: notePriority,
      robotLabel: targetRobot ? `${targetRobot.callsign} (${targetRobot.serialCode})` : '',
    });
    setNoteTitle('');
    setNoteContent('');
  };

  const handleLoadNoteIntoEditor = (note) => {
    setSelectedNoteRobotId(note.robotId);
    setNoteTitle(note.title);
    setNoteContent(note.content);
    setNotePriority(note.priority || 'Normal');
  };

  return (
    <div style={{ display: 'grid', gap: '1.5rem' }}>
      <header className="page-header" style={{ marginBottom: 0 }}>
        <div>
          <span className="eyebrow">
            <ShieldCheck size={14} /> Protected Authenticated Operator Workspace
          </span>
          <h1 className="page-title">{user?.displayName || 'Operator'} Command Profile</h1>
          <p className="page-subtitle">
            Private, UID-isolated persistent records synced with Firebase Auth &amp; Cloud Firestore. Remains intact across logout and subsequent login.
          </p>
        </div>

        <button
          type="button"
          className="btn btn-danger btn-sm"
          onClick={async () => {
            await logout();
            navigate('/login');
          }}
        >
          <LogOut size={14} /> Sign Out
        </button>
      </header>

      {feedbackMessage && (
        <InlineAlert tone="success" message={feedbackMessage} onDismiss={dismissProfileFeedback} />
      )}
      {profileError && (
        <InlineAlert tone="error" message={profileError} onDismiss={dismissProfileFeedback} />
      )}

      {/* Account Summary & Workspace Preferences */}
      <div className="split-grid">
        <section className="card">
          <h2 style={{ margin: '0 0 0.75rem', fontSize: '1.12rem' }}>Account Identity &amp; Isolation</h2>
          <div style={{ display: 'grid', gap: '0.5rem', fontSize: '0.88rem' }}>
            <div>
              <span style={{ color: 'var(--text-muted)' }}>Display Name:</span>{' '}
              <strong>{user?.displayName}</strong>
            </div>
            <div>
              <span style={{ color: 'var(--text-muted)' }}>Authenticated Email:</span>{' '}
              <strong>{user?.email}</strong>
            </div>
            <div>
              <span style={{ color: 'var(--text-muted)' }}>Firebase UID Namespace:</span>{' '}
              <code style={{ color: '#34d399' }}>{user?.uid}</code>
            </div>
            <div>
              <span style={{ color: 'var(--text-muted)' }}>Sign-In Provider:</span>{' '}
              <span className="badge badge-cyan">{user?.providerId || 'password'}</span>
            </div>
            <div>
              <span style={{ color: 'var(--text-muted)' }}>Personal Records Summary:</span>{' '}
              <strong>{favoriteRobots.length}</strong> watchlist units ·{' '}
              <strong>{operatorNotes.length}</strong> field notes ·{' '}
              <strong>{savedDispatches.length}</strong> bookmarked simulations
            </div>
          </div>
        </section>

        <section className="card">
          <h2 style={{ margin: '0 0 0.75rem', fontSize: '1.12rem', display: 'flex', alignItems: 'center', gap: '0.45rem' }}>
            <Settings size={17} style={{ color: '#38bdf8' }} /> Persistent Workspace Preferences
          </h2>
          <div className="form-grid">
            <label className="field-group">
              <span className="field-label">Default Theater Sector</span>
              <select
                className="select"
                value={profile.preferences?.defaultSector || 'All'}
                onChange={(e) => updatePreferences({ defaultSector: e.target.value })}
              >
                <option value="All">All Sectors</option>
                {SECTOR_OPTIONS.map((s) => (
                  <option key={s} value={s}>{s}</option>
                ))}
              </select>
            </label>

            <label className="field-group">
              <span className="field-label">Preferred Catalog Page Size</span>
              <select
                className="select"
                value={profile.preferences?.preferredPageSize || 12}
                onChange={(e) => updatePreferences({ preferredPageSize: Number(e.target.value) })}
              >
                {PAGE_SIZE_OPTIONS.map((sz) => (
                  <option key={sz} value={sz}>{sz} units / page</option>
                ))}
              </select>
            </label>
          </div>
        </section>
      </div>

      {/* Pinned Watchlist Robotic Units */}
      <section className="card">
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '0.9rem', flexWrap: 'wrap', gap: '0.5rem' }}>
          <h2 style={{ margin: 0, fontSize: '1.15rem', display: 'flex', alignItems: 'center', gap: '0.45rem' }}>
            <Star size={18} style={{ color: '#fbbf24' }} /> Pinned Watchlist Units ({favoriteRobots.length})
          </h2>
          <Link to="/items" className="btn btn-outline btn-sm">
            Browse Fleet to Pin More →
          </Link>
        </div>

        {favoriteRobots.length === 0 ? (
          <p style={{ margin: 0, color: 'var(--text-secondary)', fontSize: '0.88rem' }}>
            No robotic units pinned yet. Click the star icon on any unit card in the Fleet Registry.
          </p>
        ) : (
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(265px, 1fr))', gap: '0.75rem' }}>
            {favoriteRobots.map((robot) => (
              <div
                key={robot.id}
                style={{
                  padding: '0.85rem 1rem',
                  borderRadius: '10px',
                  background: 'var(--bg-base)',
                  border: '1px solid var(--border-subtle)',
                  display: 'grid',
                  gap: '0.4rem',
                }}
              >
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                  <span style={{ fontFamily: 'var(--font-mono)', fontSize: '0.76rem', color: '#34d399' }}>
                    {robot.serialCode}
                  </span>
                  <StatusBadge value={robot.status} />
                </div>
                <Link to={`/items/${robot.id}`} style={{ fontWeight: 700, fontSize: '0.95rem' }}>
                  {robot.callsign}
                </Link>
                <div style={{ fontSize: '0.78rem', color: 'var(--text-secondary)' }}>
                  {robot.sector} · Battery {robot.battery}% · {robot.maxPayloadKg} kg
                </div>
                <div style={{ display: 'flex', gap: '0.45rem', marginTop: '0.3rem' }}>
                  <Link to={`/items/${robot.id}`} className="btn btn-secondary btn-sm">
                    Inspect
                  </Link>
                  <button
                    type="button"
                    className="btn btn-danger btn-sm"
                    onClick={() => toggleFavoriteRobot(robot.id, robot.callsign)}
                  >
                    Unpin
                  </button>
                </div>
              </div>
            ))}
          </div>
        )}
      </section>

      {/* Personal Operator Field Notes CRUD */}
      <div className="split-grid">
        <section className="card">
          <h2 style={{ margin: '0 0 0.75rem', fontSize: '1.15rem', display: 'flex', alignItems: 'center', gap: '0.45rem' }}>
            <Plus size={17} style={{ color: '#34d399' }} /> Add / Update Personal Robot Note
          </h2>
          <form onSubmit={handleAddOrUpdateNote} style={{ display: 'grid', gap: '0.8rem' }}>
            <div className="field-group">
              <label className="field-label" htmlFor="prof-note-robot">Target Robotic Unit</label>
              <select
                id="prof-note-robot"
                className="select"
                value={selectedNoteRobotId}
                onChange={(e) => setSelectedNoteRobotId(Number(e.target.value))}
              >
                {allRobots.slice(0, 60).map((r) => (
                  <option key={r.id} value={r.id}>
                    {r.serialCode} · {r.callsign}
                  </option>
                ))}
              </select>
            </div>

            <div className="form-grid">
              <div className="field-group">
                <label className="field-label" htmlFor="prof-note-title">Note Title</label>
                <input
                  id="prof-note-title"
                  className="input"
                  placeholder="Calibration or maintenance log"
                  value={noteTitle}
                  onChange={(e) => setNoteTitle(e.target.value)}
                />
              </div>
              <div className="field-group">
                <label className="field-label" htmlFor="prof-note-prio">Priority</label>
                <select
                  id="prof-note-prio"
                  className="select"
                  value={notePriority}
                  onChange={(e) => setNotePriority(e.target.value)}
                >
                  <option value="Normal">Normal</option>
                  <option value="Watch">Watch</option>
                  <option value="Urgent">Urgent</option>
                </select>
              </div>
            </div>

            <div className="field-group">
              <label className="field-label" htmlFor="prof-note-body">Note Content *</label>
              <textarea
                id="prof-note-body"
                rows={3}
                className="textarea"
                placeholder="Write private engineering observations for this unit..."
                value={noteContent}
                onChange={(e) => setNoteContent(e.target.value)}
                required
              />
            </div>

            <button type="submit" className="btn btn-primary btn-sm" style={{ width: 'fit-content' }}>
              Save Operator Note
            </button>
          </form>
        </section>

        <section className="card">
          <h2 style={{ margin: '0 0 0.75rem', fontSize: '1.15rem', display: 'flex', alignItems: 'center', gap: '0.45rem' }}>
            <FileText size={17} style={{ color: '#c4b5fd' }} /> Saved Field Notes ({operatorNotes.length})
          </h2>
          {operatorNotes.length === 0 ? (
            <p style={{ margin: 0, color: 'var(--text-secondary)', fontSize: '0.86rem' }}>
              No personal field notes saved yet.
            </p>
          ) : (
            <div style={{ display: 'grid', gap: '0.65rem' }}>
              {operatorNotes.map((note) => (
                <div
                  key={note.robotId}
                  style={{
                    padding: '0.75rem 0.9rem',
                    borderRadius: '8px',
                    background: 'var(--bg-base)',
                    border: '1px solid var(--border-subtle)',
                    display: 'grid',
                    gap: '0.35rem',
                  }}
                >
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: '0.5rem' }}>
                    <Link to={`/items/${note.robotId}`} style={{ fontWeight: 700, fontSize: '0.9rem', color: '#34d399' }}>
                      {note.title}
                    </Link>
                    <span className="badge badge-slate">{note.priority}</span>
                  </div>
                  <p style={{ margin: 0, fontSize: '0.84rem', color: 'var(--text-secondary)' }}>{note.content}</p>
                  <div style={{ display: 'flex', gap: '0.45rem', marginTop: '0.25rem' }}>
                    <button
                      type="button"
                      className="btn btn-secondary btn-sm"
                      onClick={() => handleLoadNoteIntoEditor(note)}
                    >
                      Edit
                    </button>
                    <button
                      type="button"
                      className="btn btn-danger btn-sm"
                      onClick={() => deleteOperatorNote(note.robotId, note.robot?.callsign)}
                    >
                      <Trash2 size={13} /> Delete
                    </button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </section>
      </div>

      {/* Bookmarked Dispatch Simulations & Personal Activity Log */}
      <div className="split-grid">
        <section className="card">
          <h2 style={{ margin: '0 0 0.75rem', fontSize: '1.12rem', display: 'flex', alignItems: 'center', gap: '0.45rem' }}>
            <Bookmark size={17} style={{ color: '#67e8f9' }} /> Bookmarked Dispatch Reports ({savedDispatches.length})
          </h2>
          {savedDispatches.length === 0 ? (
            <p style={{ margin: 0, color: 'var(--text-secondary)', fontSize: '0.86rem' }}>
              Bookmark simulation reports on the{' '}
              <Link to="/missions" style={{ color: '#34d399' }}>Missions &amp; Simulator</Link> page to review them here.
            </p>
          ) : (
            <div style={{ display: 'grid', gap: '0.55rem' }}>
              {savedDispatches.map((sim) => (
                <div
                  key={sim.id}
                  style={{
                    padding: '0.7rem 0.85rem',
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
                    <strong style={{ fontSize: '0.86rem' }}>{sim.missionTitle}</strong>
                    <div style={{ fontSize: '0.76rem', color: 'var(--text-secondary)' }}>
                      {sim.id} · Score {sim.outcomeScore}/100 · {sim.verdict}
                    </div>
                  </div>
                  <button
                    type="button"
                    className="btn btn-danger btn-sm"
                    onClick={() => toggleSavedDispatch(sim.id, sim.missionTitle)}
                  >
                    Remove
                  </button>
                </div>
              ))}
            </div>
          )}
        </section>

        <section className="card">
          <h2 style={{ margin: '0 0 0.75rem', fontSize: '1.12rem', display: 'flex', alignItems: 'center', gap: '0.45rem' }}>
            <Activity size={17} style={{ color: '#34d399' }} /> Personal Operator Activity Log
          </h2>
          <div style={{ display: 'grid', gap: '0.45rem', maxHeight: '260px', overflowY: 'auto' }}>
            {(profile.activityLog || []).map((item) => (
              <div
                key={item.id}
                style={{
                  padding: '0.55rem 0.75rem',
                  borderRadius: '8px',
                  background: 'var(--bg-base)',
                  border: '1px solid var(--border-subtle)',
                  fontSize: '0.8rem',
                }}
              >
                <div>{item.action}</div>
                <div style={{ fontSize: '0.72rem', color: 'var(--text-muted)' }}>
                  {new Date(item.timestamp).toLocaleString()}
                </div>
              </div>
            ))}
          </div>
        </section>
      </div>
    </div>
  );
}
