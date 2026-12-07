export type Direction = 'NORTH' | 'SOUTH' | 'EAST' | 'WEST';

export type SignalColor = 'GREEN' | 'YELLOW' | 'RED' | 'ALL_RED';

export type VehicleType = 'EMERGENCY' | 'TRUCK' | 'FORKLIFT' | 'EMPLOYEE_VEHICLE';

export type OperatingMode =
  | 'AUTOMATIC'
  | 'MANUAL'
  | 'EMERGENCY'
  | 'DEGRADED'
  | 'FAIL_SAFE';

export type ControllerHealth =
  | 'ONLINE'
  | 'OFFLINE'
  | 'ACKNOWLEDGED'
  | 'PENDING_ACK'
  | 'NACK';

export type EventType =
  | 'VEHICLE_ARRIVED'
  | 'VEHICLE_CLEARED'
  | 'MANUAL_GREEN_REQUEST'
  | 'RETURN_TO_AUTOMATIC'
  | 'EMERGENCY_OVERRIDE'
  | 'CONTROLLER_ACK'
  | 'CONTROLLER_NACK'
  | 'MODE_CHANGE';

export interface VehicleItem {
  id: string;
  type: VehicleType;
  direction: Direction;
  arrivedAt: string;
  waitSeconds: number;
}

export interface DirectionSignalState {
  desired: SignalColor;
  actual: SignalColor;
  queue: VehicleItem[];
}

export interface JunctionConfig {
  id: string;
  name: string;
  zone: string;
  directions: Direction[];
  greenDurationSec: number;
  yellowDurationSec: number;
  allRedDurationSec: number;
  status: 'OPERATIONAL' | 'DEGRADED' | 'OFFLINE';
  operatingMode: OperatingMode;
  controllerHealth: ControllerHealth;
  lastAckMessage: string;
  lastSync: string;
  activePhase: 'NS_GREEN' | 'EW_GREEN' | 'TRANSITION_YELLOW' | 'TRANSITION_ALL_RED';
  transitionCountdownSec: number;
  signals: Record<Direction, DirectionSignalState>;
}

export interface TelemetryEvent {
  id: string;
  vehicleId: string;
  vehicleType: VehicleType;
  direction: Direction;
  eventType: 'VEHICLE_ARRIVED' | 'VEHICLE_CLEARED';
  sequenceNumber: number;
  timestamp: string;
  status: 'PROCESSED' | 'QUEUED' | 'REJECTED';
}

export interface AuditRecord {
  id: string;
  timestamp: string;
  eventType: EventType;
  junctionId: string;
  junctionName: string;
  direction: Direction | 'ALL';
  vehicleType: VehicleType | 'SYSTEM';
  operatingMode: OperatingMode;
  desiredState: string;
  actualState: string;
  result: 'ACCEPTED' | 'REJECTED' | 'TIMEOUT' | 'SAFE_FALLBACK';
  details: string;
}

export interface StressTestStep {
  id: string;
  step: number;
  operation: string;
  status: 'COMPLETED' | 'REJECTED' | 'SAFE_GUARDED';
  latencyMs: number;
  modeAfter: OperatingMode;
  invariantCheck: string;
}
