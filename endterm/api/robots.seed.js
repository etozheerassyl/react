/**
 * Deterministic 120-record seed dataset for AstraOps Autonomous Robotic Units.
 * Shared by the Vite HTTP API plugin (api/robots.json & api/robots/:id.json).
 */

export const CHASSIS_CLASSES = [
  'Rover',
  'Quadruped',
  'Aerial Drone',
  'Submersible',
  'Orbital Servicer',
  'Heavy Hauler',
];

export const ROBOT_STATUSES = [
  'Active',
  'Standby',
  'Dispatched',
  'Charging',
  'Maintenance',
];

export const DEPLOYMENT_SECTORS = [
  'Tharsis Ridge',
  'Europa Ice Shelf',
  'Atacama Testbed',
  'Lunar South Pole',
  'Deep Trench Alpha',
  'Orbital Dock 4',
];

export const AUTONOMY_TIERS = [
  'Level 3 Supervised',
  'Level 4 Tactical',
  'Level 5 Full-Autonomous',
];

export const POWER_SOURCES = [
  'Solid-State Li-S',
  'RTG Isotope',
  'Hydrogen Fuel Cell',
  'Solar Array',
];

const CALLSIGN_PREFIXES = [
  'Vanguard', 'Helios', 'Kestrel', 'Atlas', 'Orion', 'Zephyr',
  'Nautilus', 'Titan', 'Aether', 'Boreas', 'Chronos', 'Draco',
  'Erebus', 'Falcon', 'Griffin', 'Hyperion', 'Icarus', 'Janus',
  'Lynx', 'Meridian',
];

const MODEL_SUFFIXES = {
  Rover: ['Mk-IV Pathfinder', 'XR-8 Regolith Explorer', 'Surveyor Prime'],
  Quadruped: ['Strider Pro', 'Canyon Hound V3', 'Apex Traverser'],
  'Aerial Drone': ['Coaxial Rotorcraft', 'Stratosphere Glider', 'VTOL Scout'],
  Submersible: ['Cryo-Hydro AUV', 'Abyssal Probe X2', 'Benthic Mapper'],
  'Orbital Servicer': ['EVA Grapple Pod', 'Truss Inspector S4', 'Docking Tug'],
  'Heavy Hauler': ['6x6 Cargo Carrier', 'Gantry Mule HD', 'Excavator Rig'],
};

const MANUFACTURERS = [
  'Kestrel Robotics',
  'Orbital Dynamics',
  'Boreal Automaton',
  'Hyperion Mechatronics',
  'Valkyrie Systems',
];

const SENSOR_BUNDLES = {
  Rover: ['Solid-State LiDAR', 'Hyperspectral Imager', 'Ground-Penetrating Radar', 'Laser Spectrometer'],
  Quadruped: ['Stereo Depth Array', 'Inertial Force-Torque IMU', 'Thermal Micro-Bolometer', 'Acoustic Anomaly Mic'],
  'Aerial Drone': ['Millimeter-Wave Radar', 'Optical Flow Gimbal', 'Gas Plume Sniffer', 'Barometric Altimeter'],
  Submersible: ['Multibeam Side-Scan Sonar', 'CTD Salinity Probe', 'Sub-Ice Laser Ranger', 'Magnetometer'],
  'Orbital Servicer': ['Star Tracker Astrometry', 'Docking Rendezvous LiDAR', 'Eddy-Current Weld Scanner', 'IR Radiometer'],
  'Heavy Hauler': ['360° Proximity Radar', 'Load-Cell Strain Matrix', 'Dual RTK-GNSS Beacons', 'Dust-Penetrating IR'],
};

const ACTUATOR_SPECS = {
  Rover: '6-wheel independent rocker-bogie drive + 5-DOF core-sampling robotic arm',
  Quadruped: '12-DOF quasi-direct-drive cycloidal legs + dorsal dorsal gripper mount',
  'Aerial Drone': 'Contra-rotating carbon coaxial rotors + 3-axis stabilized payload winch',
  Submersible: '4 vectored rim-driven thrusters + dual hydrostatic sample manipulators',
  'Orbital Servicer': 'Cold-gas reaction control thrusters + 7-DOF dexterous grapple manipulator',
  'Heavy Hauler': ' Articulated tandem hub motors + hydraulic pallet lift bed',
};

const COMMS_PROTOCOLS = [
  'Ka-Band Laser Relay (420 Mbps)',
  'S-Band Mesh Transceiver (85 Mbps)',
  'UWB Tactical Link + Delay-Tolerant Bundle',
  'Optical Free-Space Link (1.2 Gbps)',
  'Acoustic-to-Buoy Relay (12 Mbps)',
];

const SECTOR_COORDS = {
  'Tharsis Ridge': (i) => `${(11.2 + (i % 9) * 0.43).toFixed(2)}° N, ${(112.4 + (i % 11) * 0.61).toFixed(2)}° W (+3,420m)`,
  'Europa Ice Shelf': (i) => `${(42.1 + (i % 7) * 0.55).toFixed(2)}° S, ${(88.3 + (i % 13) * 0.37).toFixed(2)}° E (-410m ice)`,
  'Atacama Testbed': (i) => `${(23.8 + (i % 8) * 0.19).toFixed(2)}° S, ${(69.1 + (i % 10) * 0.24).toFixed(2)}° W (+2,510m)`,
  'Lunar South Pole': (i) => `${(88.1 + (i % 5) * 0.31).toFixed(2)}° S, ${(44.0 + (i % 12) * 1.4).toFixed(2)}° E (Shackleton Rim)`,
  'Deep Trench Alpha': (i) => `${(14.6 + (i % 6) * 0.28).toFixed(2)}° N, ${(142.2 + (i % 9) * 0.33).toFixed(2)}° E (-6,840m)`,
  'Orbital Dock 4': (i) => `LEO Inclination 51.6° · Slot D4-${String((i % 24) + 1).padStart(2, '0')} (418 km)`,
};

function seededValue(index, salt, max) {
  return ((index * 37 + salt * 17 + 13) % max);
}

export const ROBOTS_FULL_SEED = Array.from({ length: 120 }, (_, idx) => {
  const id = idx + 1;
  const serialCode = `AST-${String(id).padStart(3, '0')}`;
  const chassis = CHASSIS_CLASSES[idx % CHASSIS_CLASSES.length];
  const sector = DEPLOYMENT_SECTORS[(idx * 5 + Math.floor(idx / 6)) % DEPLOYMENT_SECTORS.length];
  const autonomyTier = AUTONOMY_TIERS[(idx * 3 + 1) % AUTONOMY_TIERS.length];
  const powerSource = POWER_SOURCES[(idx * 7 + 2) % POWER_SOURCES.length];

  // Realistic status distribution weighted toward Active & Standby
  const statusRoll = seededValue(id, 3, 20);
  let status = 'Active';
  if (statusRoll >= 9 && statusRoll <= 12) status = 'Standby';
  else if (statusRoll >= 13 && statusRoll <= 15) status = 'Dispatched';
  else if (statusRoll >= 16 && statusRoll <= 17) status = 'Charging';
  else if (statusRoll >= 18) status = 'Maintenance';

  const prefix = CALLSIGN_PREFIXES[idx % CALLSIGN_PREFIXES.length];
  const cohort = String(Math.floor(idx / CALLSIGN_PREFIXES.length) + 1).padStart(2, '0');
  const modelVariant = MODEL_SUFFIXES[chassis][idx % MODEL_SUFFIXES[chassis].length];
  const callsign = `${prefix}-${cohort} ${modelVariant}`;
  const manufacturer = MANUFACTURERS[(idx * 2 + 1) % MANUFACTURERS.length];

  const battery =
    status === 'Charging'
      ? 22 + seededValue(id, 4, 35)
      : status === 'Maintenance'
      ? 35 + seededValue(id, 5, 45)
      : 48 + seededValue(id, 6, 53);

  const integrity =
    status === 'Maintenance'
      ? 56 + seededValue(id, 7, 22)
      : 76 + seededValue(id, 8, 25);

  const reliability = Number((82.4 + (seededValue(id, 9, 174) / 10)).toFixed(1));

  const basePayloadByChassis = {
    Rover: 140,
    Quadruped: 48,
    'Aerial Drone': 18,
    Submersible: 95,
    'Orbital Servicer': 320,
    'Heavy Hauler': 950,
  };
  const maxPayloadKg = basePayloadByChassis[chassis] + seededValue(id, 11, 180);
  const operatingHours = 180 + seededValue(id, 12, 4800) + idx * 19;
  const completedMissions = 3 + seededValue(id, 13, 44);

  const month = String((idx % 9) + 1).padStart(2, '0');
  const day = String((idx % 27) + 1).padStart(2, '0');
  const lastCalibration = `2026-${month}-${day}`;
  const firmwareVersion = `AstraOS v4.${(idx % 6) + 3}.${(idx * 3) % 10}-rt`;

  return {
    id,
    serialCode,
    callsign,
    manufacturer,
    chassis,
    status,
    sector,
    autonomyTier,
    powerSource,
    battery: Math.min(100, battery),
    integrity: Math.min(100, integrity),
    reliability,
    maxPayloadKg,
    operatingHours,
    completedMissions,
    lastMissionId: id % 4 === 0 ? `MSN-${101 + (id % 10)}` : null,
    // Extended specification fields served by the single-item details endpoint
    firmwareVersion,
    coordinates: SECTOR_COORDS[sector](id),
    sensorSuite: SENSOR_BUNDLES[chassis],
    actuatorMatrix: ACTUATOR_SPECS[chassis],
    commsProtocol: COMMS_PROTOCOLS[idx % COMMS_PROTOCOLS.length],
    lastCalibration,
    summary: `${callsign} (${serialCode}) is a ${autonomyTier.toLowerCase()} ${chassis.toLowerCase()} engineered by ${manufacturer} for operations across ${sector}. Powered by a ${powerSource} core with ${maxPayloadKg} kg rated payload capacity.`,
    telemetryHistory: [
      {
        timestamp: `2026-${month}-${day}T14:20:00Z`,
        battery: Math.min(100, battery),
        integrity: Math.min(100, integrity),
        event: `Routine telemetry handshake verified in ${sector}`,
      },
      {
        timestamp: `2026-${month}-${day}T06:00:00Z`,
        battery: Math.min(100, Math.max(20, battery - 6)),
        integrity: Math.min(100, integrity),
        event: `Sensor calibration check (${SENSOR_BUNDLES[chassis][0]}) passed`,
      },
    ],
  };
});

/**
 * List endpoint payload strips extended detail-only arrays so list and detail
 * endpoints have distinct shapes and must be fetched separately.
 */
export const ROBOTS_LIST_SEED = ROBOTS_FULL_SEED.map(
  ({
    sensorSuite,
    actuatorMatrix,
    commsProtocol,
    telemetryHistory,
    coordinates,
    summary,
    ...listRecord
  }) => listRecord
);
