import {
  Body,
  Controller,
  Get,
  HttpCode,
  Param,
  Patch,
  Post,
} from '@nestjs/common';
import {
  ApiBearerAuth,
  ApiBody,
  ApiCreatedResponse,
  ApiNotFoundResponse,
  ApiOkResponse,
  ApiOperation,
  ApiParam,
  ApiTags,
} from '@nestjs/swagger';
import { z } from 'zod';
import { ScadaService } from './scada.service.js';

const directionEnum = z.enum(['NORTH', 'SOUTH', 'EAST', 'WEST']);

const createJunctionSchema = z.object({
  id: z.string().min(2),
  name: z.string().min(2),
  zone: z.string().min(2),
  greenDurationSec: z.number().int().min(5).max(120).default(25),
  yellowDurationSec: z.number().int().min(2).max(15).default(5),
  allRedDurationSec: z.number().int().min(1).max(10).default(2),
});

const updateJunctionSchema = z.object({
  name: z.string().min(2).optional(),
  zone: z.string().min(2).optional(),
  greenDurationSec: z.number().int().min(5).max(120).optional(),
  yellowDurationSec: z.number().int().min(2).max(15).optional(),
  allRedDurationSec: z.number().int().min(1).max(10).optional(),
  status: z.enum(['OPERATIONAL', 'DEGRADED', 'OFFLINE']).optional(),
});

const directionBodySchema = z.object({
  direction: directionEnum,
});

const ackBodySchema = z.object({
  health: z.enum(['ACKNOWLEDGED', 'NACK']),
  message: z.string().optional(),
});

@ApiTags('junctions')
@ApiBearerAuth()
@Controller('junctions')
export class JunctionsController {
  constructor(private readonly scadaService: ScadaService) {}

  @Get()
  @ApiOperation({ summary: 'List all factory junctions and signal states' })
  @ApiOkResponse({ description: 'Array of junction configurations and live signals' })
  findAll() {
    return this.scadaService.findAllJunctions();
  }

  @Get(':id')
  @ApiOperation({ summary: 'Get a single junction by ID' })
  @ApiParam({ name: 'id', example: 'JCT-A' })
  @ApiOkResponse({ description: 'Junction details' })
  @ApiNotFoundResponse({ description: 'Junction not found' })
  findOne(@Param('id') id: string) {
    return this.scadaService.findJunctionById(id);
  }

  @Post()
  @ApiOperation({ summary: 'Create a new junction' })
  @ApiBody({
    schema: {
      type: 'object',
      required: ['id', 'name', 'zone'],
      properties: {
        id: { type: 'string', example: 'JCT-D' },
        name: { type: 'string', example: 'Junction D — Packaging Line' },
        zone: { type: 'string', example: 'Sector 4 · Outbound' },
        greenDurationSec: { type: 'number', example: 25 },
        yellowDurationSec: { type: 'number', example: 5 },
        allRedDurationSec: { type: 'number', example: 2 },
      },
    },
  })
  @ApiCreatedResponse({ description: 'Junction created' })
  create(@Body({ schema: createJunctionSchema }) body: z.infer<typeof createJunctionSchema>) {
    return this.scadaService.createJunction(body);
  }

  @Patch(':id')
  @ApiOperation({ summary: 'Update junction timing or status' })
  @ApiParam({ name: 'id', example: 'JCT-A' })
  @ApiBody({
    schema: {
      type: 'object',
      properties: {
        name: { type: 'string' },
        zone: { type: 'string' },
        greenDurationSec: { type: 'number', example: 30 },
        yellowDurationSec: { type: 'number', example: 5 },
        allRedDurationSec: { type: 'number', example: 2 },
        status: { type: 'string', enum: ['OPERATIONAL', 'DEGRADED', 'OFFLINE'] },
      },
    },
  })
  @ApiOkResponse({ description: 'Junction updated' })
  @ApiNotFoundResponse({ description: 'Junction not found' })
  update(
    @Param('id') id: string,
    @Body({ schema: updateJunctionSchema }) body: z.infer<typeof updateJunctionSchema>,
  ) {
    return this.scadaService.updateJunction(id, body);
  }

  @Post(':id/manual-green')
  @HttpCode(200)
  @ApiOperation({ summary: 'Request manual green signal for a direction' })
  @ApiParam({ name: 'id', example: 'JCT-A' })
  @ApiBody({
    schema: {
      type: 'object',
      required: ['direction'],
      properties: {
        direction: { type: 'string', enum: ['NORTH', 'SOUTH', 'EAST', 'WEST'], example: 'NORTH' },
      },
    },
  })
  @ApiOkResponse({ description: 'Manual green applied and audit logged' })
  requestManualGreen(
    @Param('id') id: string,
    @Body({ schema: directionBodySchema }) body: z.infer<typeof directionBodySchema>,
  ) {
    return this.scadaService.requestManualGreen(id, body.direction);
  }

  @Post(':id/return-automatic')
  @HttpCode(200)
  @ApiOperation({ summary: 'Return junction to automatic phase cycling' })
  @ApiParam({ name: 'id', example: 'JCT-A' })
  @ApiOkResponse({ description: 'Junction returned to AUTOMATIC mode' })
  returnToAutomatic(@Param('id') id: string) {
    return this.scadaService.returnToAutomatic(id);
  }

  @Post(':id/emergency-override')
  @HttpCode(200)
  @ApiOperation({ summary: 'Trigger emergency vehicle priority override' })
  @ApiParam({ name: 'id', example: 'JCT-B' })
  @ApiBody({
    schema: {
      type: 'object',
      required: ['direction'],
      properties: {
        direction: { type: 'string', enum: ['NORTH', 'SOUTH', 'EAST', 'WEST'], example: 'EAST' },
      },
    },
  })
  @ApiOkResponse({ description: 'Emergency override activated' })
  emergencyOverride(
    @Param('id') id: string,
    @Body({ schema: directionBodySchema }) body: z.infer<typeof directionBodySchema>,
  ) {
    return this.scadaService.emergencyOverride(id, body.direction);
  }

  @Post(':id/ack')
  @HttpCode(200)
  @ApiOperation({ summary: 'Record PLC controller ACK or NACK' })
  @ApiParam({ name: 'id', example: 'JCT-B' })
  @ApiBody({
    schema: {
      type: 'object',
      required: ['health'],
      properties: {
        health: { type: 'string', enum: ['ACKNOWLEDGED', 'NACK'], example: 'ACKNOWLEDGED' },
        message: { type: 'string', example: 'PLC-07B: INTERLOCK_OK' },
      },
    },
  })
  @ApiOkResponse({ description: 'Controller health updated' })
  acknowledge(
    @Param('id') id: string,
    @Body({ schema: ackBodySchema }) body: z.infer<typeof ackBodySchema>,
  ) {
    return this.scadaService.acknowledgeController(id, body.health, body.message);
  }
}
