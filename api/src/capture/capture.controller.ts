import { All, Controller, Param, Req, Res, UseGuards } from '@nestjs/common';
import { ThrottlerGuard } from '@nestjs/throttler';
import type { Request, Response } from 'express';
import { CaptureService } from './capture.service.js';

@Controller('api')
export class CaptureController {
  constructor(private readonly captureService: CaptureService) {}

  @All(':roomId')
  @UseGuards(ThrottlerGuard)
  capture(
    @Param('roomId') roomId: string,
    @Req() req: Request,
    @Res() res: Response,
  ): Promise<void> {
    return this.captureService.capture(roomId, req, res);
  }
}
