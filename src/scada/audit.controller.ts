import { Controller, Get, HttpCode, Param, Post, Query } from '@nestjs/common';
import {
  ApiBearerAuth,
  ApiOkResponse,
  ApiOperation,
  ApiParam,
  ApiQuery,
  ApiTags,
} from '@nestjs/swagger';
import { ScadaService } from './scada.service.js';
import type { AuditRecord, EventType } from './scada.types.js';

@ApiTags('audit & diagnostics')
@ApiBearerAuth()
@Controller()
export class AuditController {
  constructor(private readonly scadaService: ScadaService) {}

  @Get('audit')
  @ApiOperation({ summary: 'List SCADA interlock audit records' })
  @ApiQuery({ name: 'junctionId', required: false, example: 'JCT-A' })
  @ApiQuery({
    name: 'eventType',
    required: false,
    enum: [
      'VEHICLE_ARRIVED',
      'VEHICLE_CLEARED',
      'MANUAL_GREEN_REQUEST',
      'RETURN_TO_AUTOMATIC',
      'EMERGENCY_OVERRIDE',
      'CONTROLLER_ACK',
      'CONTROLLER_NACK',
      'MODE_CHANGE',
    ],
  })
  @ApiQuery({ name: 'result', required: false, enum: ['ACCEPTED', 'REJECTED', 'TIMEOUT', 'SAFE_FALLBACK'] })
  @ApiOkResponse({ description: 'Filtered list of audit records' })
  findAudit(
    @Query('junctionId') junctionId?: string,
    @Query('eventType') eventType?: EventType,
    @Query('result') result?: AuditRecord['result'],
  ) {
    return this.scadaService.findAuditRecords({ junctionId, eventType, result });
  }

  @Post('stress-test/:junctionId')
  @HttpCode(200)
  @ApiOperation({ summary: 'Run concurrent interlock stress test on a junction' })
  @ApiParam({ name: 'junctionId', example: 'JCT-A' })
  @ApiOkResponse({ description: 'Stress test step results and invariant checks' })
  runStressTest(@Param('junctionId') junctionId: string) {
    return this.scadaService.runStressTest(junctionId);
  }
}
