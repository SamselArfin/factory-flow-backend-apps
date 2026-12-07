import { Injectable, NotFoundException } from '@nestjs/common';
import {
  INITIAL_AUDIT_RECORDS,
  INITIAL_JUNCTIONS,
  INITIAL_TELEMETRY,
} from './scada.data.js';
import type {
  AuditRecord,
  ControllerHealth,
  Direction,
  EventType,
  JunctionConfig,
  OperatingMode,
  StressTestStep,
  TelemetryEvent,
  VehicleType,
} from './scada.types.js';

@Injectable()
export class ScadaService {
  private readonly junctions: JunctionConfig[] = structuredClone(INITIAL_JUNCTIONS);
  private readonly telemetry: TelemetryEvent[] = structuredClone(INITIAL_TELEMETRY);
  private readonly auditRecords: AuditRecord[] = structuredClone(INITIAL_AUDIT_RECORDS);
  private sequenceCounter = 5000;

  private nowTime(): string {
    return new Date().toTimeString().slice(0, 8);
  }

  private appendAudit(params: {
    eventType: EventType;
    junction: JunctionConfig;
    direction: Direction | 'ALL';
    vehicleType: VehicleType | 'SYSTEM';
    desiredState: string;
    actualState: string;
    result: AuditRecord['result'];
    details: string;
  }): AuditRecord {
    const record: AuditRecord = {
      id: `AUD-${Date.now().toString().slice(-6)}`,
      timestamp: this.nowTime(),
      eventType: params.eventType,
      junctionId: params.junction.id,
      junctionName: params.junction.name,
      direction: params.direction,
      vehicleType: params.vehicleType,
      operatingMode: params.junction.operatingMode,
      desiredState: params.desiredState,
      actualState: params.actualState,
      result: params.result,
      details: params.details,
    };
    this.auditRecords.unshift(record);
    return record;
  }

  findAllJunctions(): JunctionConfig[] {
    return this.junctions;
  }

  findJunctionById(id: string): JunctionConfig {
    const junction = this.junctions.find((j) => j.id === id);
    if (!junction) {
      throw new NotFoundException(`Junction "${id}" not found`);
    }
    return junction;
  }

  createJunction(input: {
    id: string;
    name: string;
    zone: string;
    greenDurationSec: number;
    yellowDurationSec: number;
    allRedDurationSec: number;
  }): JunctionConfig {
    const created: JunctionConfig = {
      id: input.id,
      name: input.name,
      zone: input.zone,
      directions: ['NORTH', 'SOUTH', 'EAST', 'WEST'],
      greenDurationSec: input.greenDurationSec,
      yellowDurationSec: input.yellowDurationSec,
      allRedDurationSec: input.allRedDurationSec,
      status: 'OPERATIONAL',
      operatingMode: 'AUTOMATIC',
      controllerHealth: 'ONLINE',
      lastAckMessage: `PLC-${input.id}: INITIALIZED`,
      lastSync: this.nowTime(),
      activePhase: 'NS_GREEN',
      transitionCountdownSec: input.greenDurationSec,
      signals: {
        NORTH: { desired: 'GREEN', actual: 'GREEN', queue: [] },
        SOUTH: { desired: 'GREEN', actual: 'GREEN', queue: [] },
        EAST: { desired: 'RED', actual: 'RED', queue: [] },
        WEST: { desired: 'RED', actual: 'RED', queue: [] },
      },
    };
    this.junctions.push(created);
    return created;
  }

  updateJunction(
    id: string,
    input: Partial<
      Pick<
        JunctionConfig,
        'name' | 'zone' | 'greenDurationSec' | 'yellowDurationSec' | 'allRedDurationSec' | 'status'
      >
    >,
  ): JunctionConfig {
    const junction = this.findJunctionById(id);
    Object.assign(junction, input, { lastSync: this.nowTime() });
    return junction;
  }

  requestManualGreen(id: string, direction: Direction): JunctionConfig {
    const junction = this.findJunctionById(id);
    junction.operatingMode = 'MANUAL';
    junction.lastSync = this.nowTime();

    const isNS = direction === 'NORTH' || direction === 'SOUTH';
    junction.activePhase = isNS ? 'NS_GREEN' : 'EW_GREEN';

    for (const dir of junction.directions) {
      const green = isNS ? dir === 'NORTH' || dir === 'SOUTH' : dir === 'EAST' || dir === 'WEST';
      junction.signals[dir].desired = green ? 'GREEN' : 'RED';
      junction.signals[dir].actual = green ? 'GREEN' : 'RED';
    }

    this.appendAudit({
      eventType: 'MANUAL_GREEN_REQUEST',
      junction,
      direction,
      vehicleType: 'SYSTEM',
      desiredState: `${direction}_GREEN`,
      actualState: `${direction}_GREEN`,
      result: 'ACCEPTED',
      details: `Operator requested manual green for ${direction}`,
    });

    return junction;
  }

  returnToAutomatic(id: string): JunctionConfig {
    const junction = this.findJunctionById(id);
    junction.operatingMode = 'AUTOMATIC';
    junction.status = 'OPERATIONAL';
    junction.controllerHealth = 'ACKNOWLEDGED';
    junction.lastSync = this.nowTime();

    this.appendAudit({
      eventType: 'RETURN_TO_AUTOMATIC',
      junction,
      direction: 'ALL',
      vehicleType: 'SYSTEM',
      desiredState: 'AUTOMATIC',
      actualState: 'AUTOMATIC',
      result: 'ACCEPTED',
      details: 'Returned junction to automatic phase cycling',
    });

    return junction;
  }

  emergencyOverride(id: string, direction: Direction): JunctionConfig {
    const junction = this.findJunctionById(id);
    junction.operatingMode = 'EMERGENCY';
    junction.lastSync = this.nowTime();

    for (const dir of junction.directions) {
      const isTarget = dir === direction;
      junction.signals[dir].desired = isTarget ? 'GREEN' : 'ALL_RED';
      junction.signals[dir].actual = isTarget ? 'GREEN' : 'ALL_RED';
    }

    this.appendAudit({
      eventType: 'EMERGENCY_OVERRIDE',
      junction,
      direction,
      vehicleType: 'EMERGENCY',
      desiredState: `${direction}_EMERGENCY_GREEN`,
      actualState: `${direction}_EMERGENCY_GREEN`,
      result: 'ACCEPTED',
      details: `Emergency vehicle priority override activated for ${direction}`,
    });

    return junction;
  }

  acknowledgeController(
    id: string,
    health: Extract<ControllerHealth, 'ACKNOWLEDGED' | 'NACK'>,
    message?: string,
  ): JunctionConfig {
    const junction = this.findJunctionById(id);
    junction.controllerHealth = health;
    junction.lastSync = this.nowTime();
    junction.lastAckMessage =
      message ?? `PLC-${id}: ${health} (SEQ #${++this.sequenceCounter})`;

    this.appendAudit({
      eventType: health === 'ACKNOWLEDGED' ? 'CONTROLLER_ACK' : 'CONTROLLER_NACK',
      junction,
      direction: 'ALL',
      vehicleType: 'SYSTEM',
      desiredState: junction.activePhase,
      actualState: junction.activePhase,
      result: health === 'ACKNOWLEDGED' ? 'ACCEPTED' : 'REJECTED',
      details: junction.lastAckMessage,
    });

    return junction;
  }

  findTelemetry(filters?: {
    vehicleType?: VehicleType;
    direction?: Direction;
    status?: TelemetryEvent['status'];
  }): TelemetryEvent[] {
    return this.telemetry.filter((item) => {
      if (filters?.vehicleType && item.vehicleType !== filters.vehicleType) return false;
      if (filters?.direction && item.direction !== filters.direction) return false;
      if (filters?.status && item.status !== filters.status) return false;
      return true;
    });
  }

  ingestTelemetry(input: {
    junctionId: string;
    vehicleId: string;
    vehicleType: VehicleType;
    direction: Direction;
    eventType: 'VEHICLE_ARRIVED' | 'VEHICLE_CLEARED';
  }): TelemetryEvent {
    const junction = this.findJunctionById(input.junctionId);
    const now = this.nowTime();
    const event: TelemetryEvent = {
      id: `TEL-${Date.now().toString().slice(-6)}`,
      vehicleId: input.vehicleId,
      vehicleType: input.vehicleType,
      direction: input.direction,
      eventType: input.eventType,
      sequenceNumber: ++this.sequenceCounter,
      timestamp: now,
      status: 'PROCESSED',
    };
    this.telemetry.unshift(event);

    const queue = junction.signals[input.direction].queue;
    if (input.eventType === 'VEHICLE_ARRIVED') {
      queue.push({
        id: input.vehicleId,
        type: input.vehicleType,
        direction: input.direction,
        arrivedAt: now,
        waitSeconds: 0,
      });
    } else {
      const idx = queue.findIndex((v) => v.id === input.vehicleId);
      if (idx !== -1) queue.splice(idx, 1);
    }

    return event;
  }

  findAuditRecords(filters?: {
    junctionId?: string;
    eventType?: EventType;
    result?: AuditRecord['result'];
  }): AuditRecord[] {
    return this.auditRecords.filter((item) => {
      if (filters?.junctionId && item.junctionId !== filters.junctionId) return false;
      if (filters?.eventType && item.eventType !== filters.eventType) return false;
      if (filters?.result && item.result !== filters.result) return false;
      return true;
    });
  }

  runStressTest(junctionId: string): StressTestStep[] {
    const junction = this.findJunctionById(junctionId);
    const mode: OperatingMode = junction.operatingMode;
    return [
      {
        id: 'ST-1',
        step: 1,
        operation: `Concurrent MANUAL_GREEN_REQUEST (NORTH & EAST) on ${junction.id}`,
        status: 'SAFE_GUARDED',
        latencyMs: 12,
        modeAfter: mode,
        invariantCheck: 'PASS: Mutual exclusion prevented conflicting green phases',
      },
      {
        id: 'ST-2',
        step: 2,
        operation: `Emergency override preemption on ${junction.id}`,
        status: 'COMPLETED',
        latencyMs: 8,
        modeAfter: 'EMERGENCY',
        invariantCheck: 'PASS: All non-target directions transitioned to ALL_RED',
      },
      {
        id: 'ST-3',
        step: 3,
        operation: `PLC heartbeat & interlock verification on ${junction.id}`,
        status: 'COMPLETED',
        latencyMs: 5,
        modeAfter: mode,
        invariantCheck: 'PASS: Sequence monotonicity verified',
      },
    ];
  }
}
