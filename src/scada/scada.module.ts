import { Module } from '@nestjs/common';
import { AuditController } from './audit.controller.js';
import { JunctionsController } from './junctions.controller.js';
import { ScadaService } from './scada.service.js';
import { TelemetryController } from './telemetry.controller.js';

@Module({
  controllers: [JunctionsController, TelemetryController, AuditController],
  providers: [ScadaService],
  exports: [ScadaService],
})
export class ScadaModule {}
