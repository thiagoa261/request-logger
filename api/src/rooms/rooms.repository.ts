import { Injectable } from '@nestjs/common';
import { InjectDrizzle } from '@nestjs/drizzle';
import { and, eq, gt, lte } from 'drizzle-orm';
import type { NodePgDatabase } from 'drizzle-orm/node-postgres';
import { type NewRoom, type Room, rooms } from '../database/schema.js';
import type { RoomResponse } from './rooms.schemas.js';

@Injectable()
export class RoomsRepository {
  constructor(@InjectDrizzle() private readonly db: NodePgDatabase) {}

  async create(room: NewRoom): Promise<Room> {
    const [created] = await this.db.insert(rooms).values(room).returning();
    return created!;
  }

  async findActive(id: string): Promise<Room | undefined> {
    const [room] = await this.db
      .select()
      .from(rooms)
      .where(and(eq(rooms.id, id), gt(rooms.expiresAt, new Date())));
    return room;
  }

  async updateResponse(id: string, response: RoomResponse): Promise<void> {
    await this.db
      .update(rooms)
      .set({
        responseStatus: response.status,
        responseHeaders: response.headers,
        responseBody: response.body,
      })
      .where(eq(rooms.id, id));
  }

  async removeExpired(): Promise<string[]> {
    const removed = await this.db
      .delete(rooms)
      .where(lte(rooms.expiresAt, new Date()))
      .returning({ id: rooms.id });
    return removed.map(({ id }) => id);
  }

  async remove(id: string): Promise<void> {
    await this.db.delete(rooms).where(eq(rooms.id, id));
  }
}
