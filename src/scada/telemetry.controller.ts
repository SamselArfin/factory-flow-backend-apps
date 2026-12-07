import { Body, Controller, Get, Post, Query } from '@nestjs/common';
import {
  ApiBearerAuth,
  ApiBody,
  ApiCreatedResponse,
  ApiOkResponse,
  ApiOperation,
  ApiQuery,
  ApiTags,
} from '@nestjs/swagger';
import { z } from 'zod';
import { ScadaService } from './scada.service.js';
import type { Direction, TelemetryEvent, VehicleType } from './scada.types.js';

const ingestTelemetrySchema = z.object({
  junctionId: z.string().min(2),
  vehicleId: z.string().min(2),
  vehicleType: z.enum(['EMERGENCY', 'TRUCK', 'FORKLIFT', 'EMPLOYEE_VEHICLE']),
  direction: z.enum(['NORTH', 'SOUTH', 'EAST', 'WEST']),
  eventType: z.enum(['VEHICLE_ARRIVED', 'VEHICLE_CLEARED']),
});

@ApiTags('telemetry')
@ApiBearerAuth()
@Controller('telemetry')
export class TelemetryController {
  constructor(private readonly scadaService: ScadaService) {}

  @Get()
  @ApiOperation({ summary: 'List vehicle telemetry events' })
  @ApiQuery({ name: 'vehicleType', required: false, enum: ['EMERGENCY', 'TRUCK', 'FORKLIFT', 'EMPLOYEE_VEHICLE'] })
  @ApiQuery({ name: 'direction', required: false, enum: ['NORTH', 'SOUTH', 'EAST', 'WEST'] })
  @ApiQuery({ name: 'status', required: false, enum: ['PROCESSED', 'QUEUED', 'REJECTED'] })
  @ApiOkResponse({ description: 'Filtered list of telemetry events' })
  findAll(
    @Query('vehicleType') vehicleType?: VehicleType,
    @Query('direction') direction?: Direction,
    @Query('status') status?: TelemetryEvent['status'],
  ) {
    return this.scadaService.findTelemetry({ vehicleType, direction, status });
  }

  @Post()
  @ApiOperation({ summary: 'Ingest a vehicle arrival or clearance telemetry event' })
  @ApiBody({
    schema: {
      type: 'object',
      required: ['junctionId', 'vehicleId', 'vehicleType', 'direction', 'eventType'],
      properties: {
        junctionId: { type: 'string', example: 'JCT-A' },
        vehicleId: { type: 'string', example: 'TRK-990' },
        vehicleType: { type: 'string', enum: ['EMERGENCY', 'TRUCK', 'FORKLIFT', 'EMPLOYEE_VEHICLE'], example: 'TRUCK' },
        direction: { type: 'string', enum: ['NORTH', 'SOUTH', 'EAST', 'WEST'], example: 'NORTH' },
        eventType: { type: 'string', enum: ['VEHICLE_ARRIVED', 'VEHICLE_CLEARED'], example: 'VEHICLE_ARRIVED' },
      },
    },
  })
  @ApiCreatedResponse({ description: 'Telemetry event processed and junction queue updated' })
  ingest(@Body({ schema: ingestTelemetrySchema }) body: z.infer<typeof ingestTelemetrySchema>) {
    return this.scadaService.ingestTelemetry(body);
  }
}
