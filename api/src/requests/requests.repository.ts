import { Injectable } from '@nestjs/common';
import { InjectDrizzle } from '@nestjs/drizzle';
import { and, desc, eq, sql } from 'drizzle-orm';
import type { NodePgDatabase } from 'drizzle-orm/node-postgres';
import type { Database, Transaction } from '../database/database.js';
import {
  capturedRequests,
  type NewCapturedRequest,
  rooms,
} from '../database/schema.js';

const PREVIEW_BYTES = 5 * 1024 * 1024;

export interface RoomLimits {
  requests: number;
  bytes: number;
}

export const ROOM_LIMITS: RoomLimits = {
  requests: 500,
  bytes: 500 * 1024 * 1024,
};

const summaryColumns = {
  id: capturedRequests.id,
  method: capturedRequests.method,
  url: capturedRequests.url,
  receivedAt: capturedRequests.receivedAt,
  sizeBytes: capturedRequests.bodySize,
  responseStatus: capturedRequests.responseStatus,
};

export interface RequestSummary {
  id: number;
  method: string;
  url: string;
  receivedAt: Date;
  sizeBytes: number;
  responseStatus: number;
}

@Injectable()
export class RequestsRepository {
  constructor(@InjectDrizzle() private readonly db: NodePgDatabase) {}

  transaction<T>(run: (tx: Transaction) => Promise<T>): Promise<T> {
    return this.db.transaction(run);
  }

  /** Serializa as gravações da sala; devolve `false` se ela já foi excluída. */
  async lockRoom(roomId: string, tx: Transaction): Promise<boolean> {
    const locked = await tx
      .select({ id: rooms.id })
      .from(rooms)
      .where(eq(rooms.id, roomId))
      .for('no key update');
    return locked.length > 0;
  }

  async create(
    request: NewCapturedRequest,
    db: Database,
  ): Promise<RequestSummary> {
    const [summary] = await db
      .insert(capturedRequests)
      .values(request)
      .returning(summaryColumns);
    return summary!;
  }

  async prune(
    roomId: string,
    limits: RoomLimits = ROOM_LIMITS,
    db: Database = this.db,
  ): Promise<void> {
    await db.execute(sql`
      DELETE FROM captured_requests WHERE id IN (
        SELECT id FROM (
          SELECT
            id,
            row_number() OVER newest AS position,
            sum(octet_length(body)) OVER newest AS total_bytes
          FROM captured_requests
          WHERE room_id = ${roomId}
          WINDOW newest AS (ORDER BY id DESC)
        ) AS ranked
        WHERE position > 1
          AND (position > ${limits.requests} OR total_bytes > ${limits.bytes})
      )
    `);
  }

  list(roomId: string): Promise<RequestSummary[]> {
    return this.db
      .select(summaryColumns)
      .from(capturedRequests)
      .where(eq(capturedRequests.roomId, roomId))
      .orderBy(desc(capturedRequests.id));
  }

  async find(roomId: string, id: number) {
    const [request] = await this.db
      .select({
        ...summaryColumns,
        ip: capturedRequests.ip,
        headers: capturedRequests.headers,
        preview: sql<Buffer>`substring(${capturedRequests.body} from 1 for ${PREVIEW_BYTES}::int)`,
        storedBytes: sql<number>`octet_length(${capturedRequests.body})`,
        bodyTruncated: capturedRequests.bodyTruncated,
        responseHeaders: capturedRequests.responseHeaders,
        responseBody: capturedRequests.responseBody,
      })
      .from(capturedRequests)
      .where(this.belongsTo(roomId, id));
    return request;
  }

  async findBodySize(roomId: string, id: number): Promise<number | undefined> {
    const [request] = await this.db
      .select({ size: sql<number>`octet_length(${capturedRequests.body})` })
      .from(capturedRequests)
      .where(this.belongsTo(roomId, id));
    return request?.size;
  }

  async findBodyChunk(
    roomId: string,
    id: number,
    start: number,
    length: number,
  ): Promise<Buffer | undefined> {
    const [request] = await this.db
      .select({
        chunk: sql<Buffer>`substring(${capturedRequests.body} from ${start + 1}::int for ${length}::int)`,
      })
      .from(capturedRequests)
      .where(this.belongsTo(roomId, id));
    return request?.chunk;
  }

  private belongsTo(roomId: string, id: number) {
    return and(
      eq(capturedRequests.id, id),
      eq(capturedRequests.roomId, roomId),
    );
  }
}
