import { randomInt } from 'node:crypto';
import {
  Injectable,
  NotFoundException,
  UnauthorizedException,
} from '@nestjs/common';
import { EventEmitter2 } from '@nestjs/event-emitter';
import type { Room } from '../database/schema.js';
import { hashPassword, verifyPassword } from './password.js';
import { RoomTokensService } from './room-tokens.service.js';
import { ROOM_CLOSED, type RoomClosedEvent } from './rooms.events.js';
import { RoomsRepository } from './rooms.repository.js';
import type { CreateRoomInput, RoomResponse } from './rooms.schemas.js';

const ID_ALPHABET = 'abcdefghijklmnopqrstuvwxyz0123456789';
const ID_LENGTH = 16;
const ID_PATTERN = /^[a-z0-9]{16}$/;

export interface RoomView {
  id: string;
  isPrivate: boolean;
  createdAt: Date;
  expiresAt: Date;
}

const DEFAULT_RESPONSE: RoomResponse = {
  status: 200,
  headers: [['Content-Type', 'application/json']],
  body: '{"ok":true}',
};

const generateId = () =>
  Array.from(
    { length: ID_LENGTH },
    () => ID_ALPHABET[randomInt(ID_ALPHABET.length)],
  ).join('');

@Injectable()
export class RoomsService {
  constructor(
    private readonly repository: RoomsRepository,
    private readonly tokens: RoomTokensService,
    private readonly events: EventEmitter2,
  ) {}

  async create({
    durationMinutes,
    password,
  }: CreateRoomInput): Promise<{ room: RoomView; accessToken: string | null }> {
    const createdAt = new Date();
    const room = await this.repository.create({
      id: generateId(),
      passwordHash: password ? await hashPassword(password) : null,
      responseStatus: DEFAULT_RESPONSE.status,
      responseHeaders: DEFAULT_RESPONSE.headers,
      responseBody: DEFAULT_RESPONSE.body,
      createdAt,
      expiresAt: new Date(createdAt.getTime() + durationMinutes * 60_000),
    });
    return {
      room: this.toView(room),
      accessToken: room.passwordHash ? await this.tokens.issue(room) : null,
    };
  }

  async findActive(roomId: string): Promise<Room> {
    const room = ID_PATTERN.test(roomId)
      ? await this.repository.findActive(roomId)
      : undefined;
    if (!room) throw new NotFoundException('Sala não encontrada ou expirada');
    return room;
  }

  async view(roomId: string): Promise<RoomView> {
    return this.toView(await this.findActive(roomId));
  }

  async enter(
    roomId: string,
    password: string,
  ): Promise<{ accessToken: string }> {
    const room = await this.findActive(roomId);
    if (
      room.passwordHash &&
      !(await verifyPassword(password, room.passwordHash))
    ) {
      throw new UnauthorizedException('Senha incorreta');
    }
    return { accessToken: await this.tokens.issue(room) };
  }

  async assertAccess(roomId: string, accessToken?: string): Promise<Room> {
    const room = await this.findActive(roomId);
    if (!room.passwordHash) return room;
    if (!accessToken || !(await this.tokens.isValid(room.id, accessToken))) {
      throw new UnauthorizedException('Informe a senha da sala');
    }
    return room;
  }

  async getResponse(roomId: string): Promise<RoomResponse> {
    return this.toResponse(await this.findActive(roomId));
  }

  async updateResponse(
    roomId: string,
    response: RoomResponse,
  ): Promise<RoomResponse> {
    await this.repository.updateResponse(roomId, response);
    return response;
  }

  async remove(roomId: string): Promise<void> {
    await this.repository.remove(roomId);
    this.events.emit(ROOM_CLOSED, { roomId } satisfies RoomClosedEvent);
  }

  private toView(room: Room): RoomView {
    return {
      id: room.id,
      isPrivate: room.passwordHash !== null,
      createdAt: room.createdAt,
      expiresAt: room.expiresAt,
    };
  }

  private toResponse(room: Room): RoomResponse {
    return {
      status: room.responseStatus,
      headers: room.responseHeaders,
      body: room.responseBody,
    };
  }
}
