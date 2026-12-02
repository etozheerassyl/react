/**
 * Documented Data Models, Constants & Validation Rules for AstraOps.
 *
 * @typedef {Object} RobotSummary
 * @property {number} id
 * @property {string} serialCode
 * @property {string} callsign
 * @property {string} manufacturer
 * @property {string} chassis
 * @property {string} status
 * @property {string} sector
 * @property {string} autonomyTier
 * @property {string} powerSource
 * @property {number} battery
 * @property {number} integrity
 * @property {number} reliability
 * @property {number} maxPayloadKg
 * @property {number} operatingHours
 * @property {number} completedMissions
 * @property {string|null} lastMissionId
 *
 * @typedef {RobotSummary & {
 *   firmwareVersion: string,
 *   coordinates: string,
 *   sensorSuite: string[],
 *   actuatorMatrix: string,
 *   commsProtocol: string,
 *   lastCalibration: string,
 *   summary: string,
 *   telemetryHistory: Array<{timestamp: string, battery: number, integrity: number, event: string}>
 * }} RobotDetail
 *
 * @typedef {Object} Mission
 * @property {string} id
 * @property {string} code
 * @property {string} title
 * @property {string} sector
 * @property {string} objectiveType
 * @property {'Low'|'Moderate'|'High'|'Extreme'} hazardLevel
 * @property {number} requiredPayloadKg
 * @property {string} minAutonomyTier
 * @property {number} estimatedDurationHrs
 * @property {'Standard'|'High'|'Critical'} priority
 * @property {'Planned'|'Ready'|'In Progress'|'Completed'|'Aborted'} status
 * @property {number[]} assignedRobotIds
 * @property {number|null} outcomeScore
 * @property {string|null} lastOutcomeSummary
 * @property {string} briefing
 * @property {string} createdAt
 * @property {string} updatedAt
 *
 * @typedef {Object} DispatchRecord
 * @property {string} id
 * @property {string} missionId
 * @property {string} missionTitle
 * @property {string} sector
 * @property {string} hazardLevel
 * @property {number[]} robotIds
 * @property {string[]} robotCallsigns
 * @property {number} successProbability
 * @property {number} outcomeScore
 * @property {string} verdict
 * @property {number} totalPayloadKg
 * @property {number} requiredPayloadKg
 * @property {number} avgBatteryDrain
 * @property {number} avgIntegrityWear
 * @property {string} executedBy
 * @property {string} executedAt
 * @property {string[]} phases
 */

export const CHASSIS_OPTIONS = [
  'Rover',
  'Quadruped',
  'Aerial Drone',
  'Submersible',
  'Orbital Servicer',
  'Heavy Hauler',
];

export const STATUS_OPTIONS = [
  'Active',
  'Standby',
  'Dispatched',
  'Charging',
  'Maintenance',
];

export const SECTOR_OPTIONS = [
  'Tharsis Ridge',
  'Europa Ice Shelf',
  'Atacama Testbed',
  'Lunar South Pole',
  'Deep Trench Alpha',
  'Orbital Dock 4',
];

export const AUTONOMY_OPTIONS = [
  'Level 3 Supervised',
  'Level 4 Tactical',
  'Level 5 Full-Autonomous',
];

export const POWER_OPTIONS = [
  'Solid-State Li-S',
  'RTG Isotope',
  'Hydrogen Fuel Cell',
  'Solar Array',
];

export const OBJECTIVE_TYPES = [
  'Geological Survey',
  'Cryo-Core Extraction',
  'Relay Array Repair',
  'Search & Recovery',
  'Cargo Resupply',
  'Radiation Mapping',
];

export const HAZARD_LEVELS = ['Low', 'Moderate', 'High', 'Extreme'];
export const MISSION_PRIORITIES = ['Standard', 'High', 'Critical'];
export const MISSION_STATUSES = ['Planned', 'Ready', 'In Progress', 'Completed', 'Aborted'];

export const SORT_OPTIONS = [
  { value: 'reliability-desc', label: 'Reliability: High → Low' },
  { value: 'reliability-asc', label: 'Reliability: Low → High' },
  { value: 'battery-desc', label: 'Battery Reserve: High → Low' },
  { value: 'battery-asc', label: 'Battery Reserve: Low → High' },
  { value: 'payload-desc', label: 'Payload Capacity: Heavy → Light' },
  { value: 'payload-asc', label: 'Payload Capacity: Light → Heavy' },
  { value: 'hours-desc', label: 'Operating Hours: Most → Least' },
  { value: 'callsign-asc', label: 'Callsign: A → Z' },
];

export const PAGE_SIZE_OPTIONS = [8, 12, 24, 48];

export const DEFAULT_ROBOT_QUERY = {
  q: '',
  chassis: 'All',
  status: 'All',
  sector: 'All',
  tier: 'All',
  power: 'All',
  minBattery: 0,
  favoritesOnly: false,
  sort: 'reliability-desc',
  page: 1,
  limit: 12,
};

const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;
const HAS_NUMBER_REGEX = /\d/;
const HAS_SPECIAL_REGEX = /[^A-Za-z0-9]/;

/**
 * Evaluates password complexity requirements mandated by project spec:
 * - At least 8 characters
 * - At least one number
 * - At least one special character
 */
export function evaluatePasswordComplexity(password = '') {
  const raw = String(password);
  const minLength = raw.length >= 8;
  const hasNumber = HAS_NUMBER_REGEX.test(raw);
  const hasSpecial = HAS_SPECIAL_REGEX.test(raw);
  return {
    minLength,
    hasNumber,
    hasSpecial,
    isValid: minLength && hasNumber && hasSpecial,
  };
}

export function validateSignupForm({ displayName = '', email = '', password = '', confirmPassword = '' }) {
  const errors = {};
  const trimmedEmail = String(email).trim();
  const trimmedName = String(displayName).trim();

  if (trimmedName.length < 2) {
    errors.displayName = 'Operator callsign/name must be at least 2 characters.';
  }
  if (!EMAIL_REGEX.test(trimmedEmail)) {
    errors.email = 'Please enter a valid email address (e.g. operator@astraops.io).';
  }

  const complexity = evaluatePasswordComplexity(password);
  if (!complexity.isValid) {
    errors.password =
      'Password must be at least 8 characters and include at least 1 number and 1 special character.';
  }

  if (!confirmPassword || password !== confirmPassword) {
    errors.confirmPassword = 'Password confirmation does not match.';
  }

  return {
    isValid: Object.keys(errors).length === 0,
    errors,
    complexity,
  };
}

export function validateLoginForm({ email = '', password = '' }) {
  const errors = {};
  if (!EMAIL_REGEX.test(String(email).trim())) {
    errors.email = 'Enter a valid email address.';
  }
  if (!password || String(password).length < 1) {
    errors.password = 'Password is required.';
  }
  return {
    isValid: Object.keys(errors).length === 0,
    errors,
  };
}

export function validateMissionForm(input = {}) {
  const errors = {};
  const title = String(input.title || '').trim();
  const briefing = String(input.briefing || '').trim();
  const payload = Number(input.requiredPayloadKg);
  const duration = Number(input.estimatedDurationHrs);

  if (title.length < 4 || title.length > 90) {
    errors.title = 'Mission title must be between 4 and 90 characters.';
  }
  if (!SECTOR_OPTIONS.includes(input.sector)) {
    errors.sector = 'Select a valid deployment sector.';
  }
  if (!OBJECTIVE_TYPES.includes(input.objectiveType)) {
    errors.objectiveType = 'Select a valid mission objective type.';
  }
  if (!HAZARD_LEVELS.includes(input.hazardLevel)) {
    errors.hazardLevel = 'Select a valid environmental hazard level.';
  }
  if (!AUTONOMY_OPTIONS.includes(input.minAutonomyTier)) {
    errors.minAutonomyTier = 'Select a minimum autonomy tier.';
  }
  if (!Number.isFinite(payload) || payload < 5 || payload > 5000) {
    errors.requiredPayloadKg = 'Required payload must be between 5 kg and 5,000 kg.';
  }
  if (!Number.isFinite(duration) || duration < 1 || duration > 240) {
    errors.estimatedDurationHrs = 'Estimated duration must be between 1 and 240 hours.';
  }
  if (briefing.length < 12) {
    errors.briefing = 'Provide a meaningful mission briefing (at least 12 characters).';
  }

  return {
    isValid: Object.keys(errors).length === 0,
    errors,
  };
}
