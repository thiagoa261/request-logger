import { Module } from '@nestjs/common';
import { RequestsModule } from '../requests/requests.module.js';
import { RoomsModule } from '../rooms/rooms.module.js';
import { CaptureController } from './capture.controller.js';
import { CaptureService } from './capture.service.js';

@Module({
  imports: [RoomsModule, RequestsModule],
  controllers: [CaptureController],
  providers: [CaptureService],
})
export class CaptureModule {}
