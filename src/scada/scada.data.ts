import type { AuditRecord, JunctionConfig, TelemetryEvent } from './scada.types.js';

export const INITIAL_JUNCTIONS: JunctionConfig[] = [
  {
    id: 'JCT-A',
    name: 'Junction A — Bay 4 Assembly',
    zone: 'Sector 1 · Heavy Manufacturing',
    directions: ['NORTH', 'SOUTH', 'EAST', 'WEST'],
    greenDurationSec: 25,
    yellowDurationSec: 5,
    allRedDurationSec: 2,
    status: 'OPERATIONAL',
    operatingMode: 'AUTOMATIC',
    controllerHealth: 'ACKNOWLEDGED',
    lastAckMessage: 'PLC-04A: PHASE_NS_GREEN_LOCKED (SEQ #4821)',
    lastSync: '14:58:42.104',
    activePhase: 'NS_GREEN',
    transitionCountdownSec: 18,
    signals: {
      NORTH: {
        desired: 'GREEN',
        actual: 'GREEN',
        queue: [
          { id: 'TRK-402', type: 'TRUCK', direction: 'NORTH', arrivedAt: '14:58:12', waitSeconds: 14 },
          { id: 'FLK-118', type: 'FORKLIFT', direction: 'NORTH', arrivedAt: '14:58:24', waitSeconds: 8 },
        ],
      },
      SOUTH: {
        desired: 'GREEN',
        actual: 'GREEN',
        queue: [
          { id: 'EMP-901', type: 'EMPLOYEE_VEHICLE', direction: 'SOUTH', arrivedAt: '14:58:19', waitSeconds: 11 },
        ],
      },
      EAST: {
        desired: 'RED',
        actual: 'RED',
        queue: [
          { id: 'TRK-309', type: 'TRUCK', direction: 'EAST', arrivedAt: '14:57:55', waitSeconds: 28 },
          { id: 'FLK-204', type: 'FORKLIFT', direction: 'EAST', arrivedAt: '14:58:05', waitSeconds: 21 },
          { id: 'EMP-512', type: 'EMPLOYEE_VEHICLE', direction: 'EAST', arrivedAt: '14:58:31', waitSeconds: 5 },
        ],
      },
      WEST: {
        desired: 'RED',
        actual: 'RED',
        queue: [
          { id: 'FLK-089', type: 'FORKLIFT', direction: 'WEST', arrivedAt: '14:58:01', waitSeconds: 24 },
        ],
      },
    },
  },
  {
    id: 'JCT-B',
    name: 'Junction B — Logistics Gate',
    zone: 'Sector 2 · Inbound/Outbound Freight',
    directions: ['NORTH', 'SOUTH', 'EAST', 'WEST'],
    greenDurationSec: 30,
    yellowDurationSec: 5,
    allRedDurationSec: 2,
    status: 'DEGRADED',
    operatingMode: 'DEGRADED',
    controllerHealth: 'PENDING_ACK',
    lastAckMessage: 'PLC-07B: AWAITING_INTERLOCK_VERIFY (SEQ #1904)',
    lastSync: '14:58:39.880',
    activePhase: 'EW_GREEN',
    transitionCountdownSec: 4,
    signals: {
      NORTH: {
        desired: 'RED',
        actual: 'RED',
        queue: [
          { id: 'TRK-881', type: 'TRUCK', direction: 'NORTH', arrivedAt: '14:57:40', waitSeconds: 41 },
        ],
      },
      SOUTH: { desired: 'RED', actual: 'RED', queue: [] },
      EAST: {
        desired: 'GREEN',
        actual: 'YELLOW',
        queue: [
          { id: 'AMB-001', type: 'EMERGENCY', direction: 'EAST', arrivedAt: '14:58:35', waitSeconds: 3 },
          { id: 'TRK-552', type: 'TRUCK', direction: 'EAST', arrivedAt: '14:58:10', waitSeconds: 19 },
        ],
      },
      WEST: {
        desired: 'GREEN',
        actual: 'GREEN',
        queue: [
          { id: 'FLK-331', type: 'FORKLIFT', direction: 'WEST', arrivedAt: '14:58:22', waitSeconds: 9 },
        ],
      },
    },
  },
  {
    id: 'JCT-C',
    name: 'Junction C — Cold Storage Dock',
    zone: 'Sector 3 · Automated AGV Corridor',
    directions: ['NORTH', 'SOUTH', 'EAST', 'WEST'],
    greenDurationSec: 20,
    yellowDurationSec: 5,
    allRedDurationSec: 2,
    status: 'OPERATIONAL',
    operatingMode: 'AUTOMATIC',
    controllerHealth: 'ONLINE',
    lastAckMessage: 'PLC-12C: HEARTBEAT_OK (SEQ #7732)',
    lastSync: '14:58:43.002',
    activePhase: 'NS_GREEN',
    transitionCountdownSec: 12,
    signals: {
      NORTH: { desired: 'GREEN', actual: 'GREEN', queue: [] },
      SOUTH: { desired: 'GREEN', actual: 'GREEN', queue: [] },
      EAST: { desired: 'RED', actual: 'RED', queue: [] },
      WEST: { desired: 'RED', actual: 'RED', queue: [] },
    },
  },
];

export const INITIAL_TELEMETRY: TelemetryEvent[] = [
  {
    id: 'TEL-1001',
    vehicleId: 'TRK-402',
    vehicleType: 'TRUCK',
    direction: 'NORTH',
    eventType: 'VEHICLE_ARRIVED',
    sequenceNumber: 4820,
    timestamp: '14:58:12',
    status: 'PROCESSED',
  },
  {
    id: 'TEL-1002',
    vehicleId: 'AMB-001',
    vehicleType: 'EMERGENCY',
    direction: 'EAST',
    eventType: 'VEHICLE_ARRIVED',
    sequenceNumber: 1903,
    timestamp: '14:58:35',
    status: 'QUEUED',
  },
];

export const INITIAL_AUDIT_RECORDS: AuditRecord[] = [
  {
    id: 'AUD-9001',
    timestamp: '14:58:42',
    eventType: 'CONTROLLER_ACK',
    junctionId: 'JCT-A',
    junctionName: 'Junction A — Bay 4 Assembly',
    direction: 'NORTH',
    vehicleType: 'SYSTEM',
    operatingMode: 'AUTOMATIC',
    desiredState: 'NS_GREEN',
    actualState: 'NS_GREEN',
    result: 'ACCEPTED',
    details: 'PLC-04A: PHASE_NS_GREEN_LOCKED (SEQ #4821)',
  },
];
