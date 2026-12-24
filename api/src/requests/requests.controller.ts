import {
  Controller,
  Get,
  Param,
  StreamableFile,
  UseGuards,
} from '@nestjs/common';
import { z } from 'zod';
import { ResponseMessage } from '../common/response-message.decorator.js';
import { RoomAccessGuard } from '../rooms/room-access.guard.js';
import { RequestsService } from './requests.service.js';

const requestId = z.coerce.number().int().positive();

@Controller('api/rooms/:roomId/requests')
@UseGuards(RoomAccessGuard)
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
  async body(
    @Param('roomId') roomId: string,
    @Param('id', { schema: requestId }) id: number,
  ) {
    return new StreamableFile(await this.requests.body(roomId, id), {
      type: 'application/octet-stream',
      disposition: `attachment; filename="requisicao-${id}"`,
    });
  }
}
