const STATUS_TONE_MAP = {
  Active: 'badge-emerald',
  Ready: 'badge-emerald',
  Completed: 'badge-emerald',
  'Nominal Success': 'badge-emerald',
  Standby: 'badge-cyan',
  Planned: 'badge-slate',
  Dispatched: 'badge-violet',
  'In Progress': 'badge-cyan',
  Charging: 'badge-amber',
  Maintenance: 'badge-rose',
  Aborted: 'badge-rose',
  Low: 'badge-emerald',
  Moderate: 'badge-cyan',
  High: 'badge-amber',
  Extreme: 'badge-rose',
  Standard: 'badge-slate',
  Critical: 'badge-rose',
  'Level 3 Supervised': 'badge-slate',
  'Level 4 Tactical': 'badge-cyan',
  'Level 5 Full-Autonomous': 'badge-emerald',
};

export function StatusBadge({ value, prefix = '' }) {
  const toneClass = STATUS_TONE_MAP[value] || 'badge-slate';
  return (
    <span className={`badge ${toneClass}`}>
      {prefix ? `${prefix}: ${value}` : value}
    </span>
  );
}
