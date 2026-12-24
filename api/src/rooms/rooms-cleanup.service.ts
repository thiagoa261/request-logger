import { Injectable } from '@nestjs/common';
import { EventEmitter2 } from '@nestjs/event-emitter';
import { Cron, CronExpression } from '@nestjs/schedule';
import { ROOM_CLOSED, type RoomClosedEvent } from './rooms.events.js';
import { RoomsRepository } from './rooms.repository.js';

@Injectable()
export class RoomsCleanupService {
  constructor(
    private readonly repository: RoomsRepository,
    private readonly events: EventEmitter2,
  ) {}

  @Cron(CronExpression.EVERY_MINUTE)
  async removeExpired(): Promise<void> {
    for (const roomId of await this.repository.removeExpired()) {
      this.events.emit(ROOM_CLOSED, { roomId } satisfies RoomClosedEvent);
    }
  }
}
