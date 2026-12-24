import { Injectable } from '@nestjs/common';
import { InjectDrizzle } from '@nestjs/drizzle';
import { and, eq, gt } from 'drizzle-orm';
import type { NodePgDatabase } from 'drizzle-orm/node-postgres';
import { type NewRoom, type Room, rooms } from '../database/schema.js';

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

  async remove(id: string): Promise<void> {
    await this.db.delete(rooms).where(eq(rooms.id, id));
  }
}
