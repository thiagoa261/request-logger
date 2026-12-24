import {
  Body,
  Controller,
  Delete,
  Get,
  HttpCode,
  HttpStatus,
  Param,
  Post,
  Put,
  UseGuards,
} from '@nestjs/common';
import { minutes, Throttle, ThrottlerGuard } from '@nestjs/throttler';
import { ResponseMessage } from '../common/response-message.decorator.js';
import { RoomAccessGuard } from './room-access.guard.js';
import {
  type AccessRoomInput,
  accessRoomSchema,
  type CreateRoomInput,
  createRoomSchema,
  type RoomResponse,
  roomResponseSchema,
} from './rooms.schemas.js';
import { RoomsService } from './rooms.service.js';

@Controller('api/rooms')
export class RoomsController {
  constructor(private readonly rooms: RoomsService) {}

  @Post()
  @UseGuards(ThrottlerGuard)
  @Throttle({ default: { limit: 10, ttl: minutes(1) } })
  @ResponseMessage('Sala criada')
  create(@Body({ schema: createRoomSchema }) input: CreateRoomInput) {
    return this.rooms.create(input);
  }

  @Get(':roomId')
  @ResponseMessage('Sala encontrada')
  view(@Param('roomId') roomId: string) {
    return this.rooms.view(roomId);
  }

  @Post(':roomId/access')
  @HttpCode(HttpStatus.OK)
  @UseGuards(ThrottlerGuard)
  @Throttle({ default: { limit: 5, ttl: minutes(1) } })
  @ResponseMessage('Acesso liberado')
  enter(
    @Param('roomId') roomId: string,
    @Body({ schema: accessRoomSchema }) { password }: AccessRoomInput,
  ) {
    return this.rooms.enter(roomId, password);
  }

  @Delete(':roomId')
  @UseGuards(RoomAccessGuard)
  @ResponseMessage('Sala excluída')
  remove(@Param('roomId') roomId: string) {
    return this.rooms.remove(roomId);
  }

  @Get(':roomId/response')
  @UseGuards(RoomAccessGuard)
  @ResponseMessage('Resposta da sala')
  getResponse(@Param('roomId') roomId: string) {
    return this.rooms.getResponse(roomId);
  }

  @Put(':roomId/response')
  @UseGuards(RoomAccessGuard)
  @ResponseMessage('Resposta atualizada')
  updateResponse(
    @Param('roomId') roomId: string,
    @Body({ schema: roomResponseSchema }) response: RoomResponse,
  ) {
    return this.rooms.updateResponse(roomId, response);
  }
}
