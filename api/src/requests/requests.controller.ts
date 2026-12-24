import {
  Controller,
  Get,
  Param,
  StreamableFile,
  UseGuards,
} from '@nestjs/common';
import { minutes, Throttle, ThrottlerGuard } from '@nestjs/throttler';
import { z } from 'zod';
import { ResponseMessage } from '../common/response-message.decorator.js';
import { RoomAccessGuard } from '../rooms/room-access.guard.js';
import { RequestsService } from './requests.service.js';

const requestId = z.coerce.number().int().positive();

@Controller('api/rooms/:roomId/requests')
@UseGuards(ThrottlerGuard, RoomAccessGuard)
export class RequestsController {
  constructor(private readonly requests: RequestsService) {}

  @Get()
  @ResponseMessage('Requisições da sala')
  list(@Param('roomId') roomId: string) {
    return this.requests.list(roomId);
  }

  @Get(':id')
  @ResponseMessage('Requisição encontrada')
  detail(
    @Param('roomId') roomId: string,
    @Param('id', { schema: requestId }) id: number,
  ) {
    return this.requests.detail(roomId, id);
  }

  @Get(':id/body')
  @Throttle({ default: { ttl: minutes(1), limit: 30 } })
  async body(
    @Param('roomId') roomId: string,
    @Param('id', { schema: requestId }) id: number,
  ) {
    const { size, content } = await this.requests.body(roomId, id);
    return new StreamableFile(content, {
      length: size,
      type: 'application/octet-stream',
      disposition: `attachment; filename="requisicao-${id}"`,
    });
  }
}
