import { X } from 'lucide-react';
import { useEffect, useState } from 'react';
import {
  AUTONOMY_OPTIONS,
  HAZARD_LEVELS,
  MISSION_PRIORITIES,
  MISSION_STATUSES,
  OBJECTIVE_TYPES,
  SECTOR_OPTIONS,
  validateMissionForm,
} from '../../models/schemas.js';

const EMPTY_FORM = {
  title: '',
  sector: SECTOR_OPTIONS[0],
  objectiveType: OBJECTIVE_TYPES[0],
  hazardLevel: 'Moderate',
  requiredPayloadKg: 150,
  minAutonomyTier: AUTONOMY_OPTIONS[1],
  estimatedDurationHrs: 12,
  priority: 'High',
  status: 'Ready',
  briefing: '',
};

export function MissionFormModal({
  isOpen,
  initialMission = null,
  isSubmitting = false,
  onClose,
  onSubmit,
}) {
  const [formData, setFormData] = useState(EMPTY_FORM);
  const [errors, setErrors] = useState({});

  useEffect(() => {
    if (!isOpen) return;
    if (initialMission) {
      setFormData({
        title: initialMission.title || '',
        sector: initialMission.sector || SECTOR_OPTIONS[0],
        objectiveType: initialMission.objectiveType || OBJECTIVE_TYPES[0],
        hazardLevel: initialMission.hazardLevel || 'Moderate',
        requiredPayloadKg: initialMission.requiredPayloadKg ?? 150,
        minAutonomyTier: initialMission.minAutonomyTier || AUTONOMY_OPTIONS[1],
        estimatedDurationHrs: initialMission.estimatedDurationHrs ?? 12,
        priority: initialMission.priority || 'High',
        status: initialMission.status || 'Ready',
        briefing: initialMission.briefing || '',
      });
    } else {
      setFormData(EMPTY_FORM);
    }
    setErrors({});
  }, [isOpen, initialMission]);

  if (!isOpen) return null;

  const handleFieldChange = (field, value) => {
    setFormData((prev) => ({ ...prev, [field]: value }));
    if (errors[field]) {
      setErrors((prev) => {
        const next = { ...prev };
        delete next[field];
        return next;
      });
    }
  };

  const handleFormSubmit = async (e) => {
    e.preventDefault();
    const check = validateMissionForm(formData);
    if (!check.isValid) {
      setErrors(check.errors);
      return;
    }
    await onSubmit(formData);
  };

  return (
    <div className="modal-backdrop" onClick={onClose}>
      <div className="modal-panel" onClick={(e) => e.stopPropagation()} role="dialog" aria-modal="true">
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '1.1rem' }}>
          <div>
            <span className="eyebrow">Secondary Entity CRUD</span>
            <h2 style={{ margin: 0, fontSize: '1.25rem' }}>
              {initialMission ? `Edit Mission ${initialMission.code}` : 'Create New Field Mission'}
            </h2>
          </div>
          <button type="button" className="icon-btn" onClick={onClose} aria-label="Close modal">
            <X size={17} />
          </button>
        </div>

        <form onSubmit={handleFormSubmit} style={{ display: 'grid', gap: '0.95rem' }} noValidate>
          <div className="field-group">
            <label className="field-label" htmlFor="mission-title">Mission Title *</label>
            <input
              id="mission-title"
              className="input"
              value={formData.title}
              onChange={(e) => handleFieldChange('title', e.target.value)}
              placeholder="e.g. Olympus Mons Subsurface Ice Core Extraction"
            />
            {errors.title && <span className="field-error">{errors.title}</span>}
          </div>

          <div className="form-grid">
            <div className="field-group">
              <label className="field-label" htmlFor="mission-sector">Target Sector *</label>
              <select
                id="mission-sector"
                className="select"
                value={formData.sector}
                onChange={(e) => handleFieldChange('sector', e.target.value)}
              >
                {SECTOR_OPTIONS.map((s) => (
                  <option key={s} value={s}>{s}</option>
                ))}
              </select>
              {errors.sector && <span className="field-error">{errors.sector}</span>}
            </div>

            <div className="field-group">
              <label className="field-label" htmlFor="mission-obj">Objective Type *</label>
              <select
                id="mission-obj"
                className="select"
                value={formData.objectiveType}
                onChange={(e) => handleFieldChange('objectiveType', e.target.value)}
              >
                {OBJECTIVE_TYPES.map((o) => (
                  <option key={o} value={o}>{o}</option>
                ))}
              </select>
              {errors.objectiveType && <span className="field-error">{errors.objectiveType}</span>}
            </div>

            <div className="field-group">
              <label className="field-label" htmlFor="mission-hazard">Hazard Level *</label>
              <select
                id="mission-hazard"
                className="select"
                value={formData.hazardLevel}
                onChange={(e) => handleFieldChange('hazardLevel', e.target.value)}
              >
                {HAZARD_LEVELS.map((h) => (
                  <option key={h} value={h}>{h}</option>
                ))}
              </select>
              {errors.hazardLevel && <span className="field-error">{errors.hazardLevel}</span>}
            </div>

            <div className="field-group">
              <label className="field-label" htmlFor="mission-tier">Min Autonomy Tier *</label>
              <select
                id="mission-tier"
                className="select"
                value={formData.minAutonomyTier}
                onChange={(e) => handleFieldChange('minAutonomyTier', e.target.value)}
              >
                {AUTONOMY_OPTIONS.map((t) => (
                  <option key={t} value={t}>{t}</option>
                ))}
              </select>
              {errors.minAutonomyTier && <span className="field-error">{errors.minAutonomyTier}</span>}
            </div>

            <div className="field-group">
              <label className="field-label" htmlFor="mission-payload">Required Payload (kg) *</label>
              <input
                id="mission-payload"
                type="number"
                min={5}
                max={5000}
                className="input"
                value={formData.requiredPayloadKg}
                onChange={(e) => handleFieldChange('requiredPayloadKg', e.target.value)}
              />
              {errors.requiredPayloadKg && <span className="field-error">{errors.requiredPayloadKg}</span>}
            </div>

            <div className="field-group">
              <label className="field-label" htmlFor="mission-duration">Estimated Duration (hrs) *</label>
              <input
                id="mission-duration"
                type="number"
                min={1}
                max={240}
                className="input"
                value={formData.estimatedDurationHrs}
                onChange={(e) => handleFieldChange('estimatedDurationHrs', e.target.value)}
              />
              {errors.estimatedDurationHrs && <span className="field-error">{errors.estimatedDurationHrs}</span>}
            </div>

            <div className="field-group">
              <label className="field-label" htmlFor="mission-priority">Priority</label>
              <select
                id="mission-priority"
                className="select"
                value={formData.priority}
                onChange={(e) => handleFieldChange('priority', e.target.value)}
              >
                {MISSION_PRIORITIES.map((p) => (
                  <option key={p} value={p}>{p}</option>
                ))}
              </select>
            </div>

            <div className="field-group">
              <label className="field-label" htmlFor="mission-status">Lifecycle Status</label>
              <select
                id="mission-status"
                className="select"
                value={formData.status}
                onChange={(e) => handleFieldChange('status', e.target.value)}
              >
                {MISSION_STATUSES.map((s) => (
                  <option key={s} value={s}>{s}</option>
                ))}
              </select>
            </div>
          </div>

          <div className="field-group">
            <label className="field-label" htmlFor="mission-briefing">Tactical Briefing *</label>
            <textarea
              id="mission-briefing"
              rows={3}
              className="textarea"
              value={formData.briefing}
              onChange={(e) => handleFieldChange('briefing', e.target.value)}
              placeholder="Specify operational objectives, terrain constraints, and payload requirements..."
            />
            {errors.briefing && <span className="field-error">{errors.briefing}</span>}
          </div>

          <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '0.65rem', marginTop: '0.4rem' }}>
            <button type="button" className="btn btn-secondary" onClick={onClose} disabled={isSubmitting}>
              Cancel
            </button>
            <button type="submit" className="btn btn-primary" disabled={isSubmitting}>
              {isSubmitting ? 'Persisting Mission...' : initialMission ? 'Save Changes' : 'Create Mission'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
