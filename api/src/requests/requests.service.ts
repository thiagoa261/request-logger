import { Readable } from 'node:stream';
import { Injectable, NotFoundException } from '@nestjs/common';
import { EventEmitter2 } from '@nestjs/event-emitter';
import { AuditService } from '../audit/audit.service.js';
import type { HeaderPair, NewCapturedRequest } from '../database/schema.js';
import type { RoomResponse } from '../rooms/rooms.schemas.js';
import { type BodyView, toBodyView } from './body-view.js';
import {
  REQUEST_CAPTURED,
  type RequestCapturedEvent,
} from './requests.events.js';
import {
  type RequestSummary,
  RequestsRepository,
  ROOM_LIMITS,
} from './requests.repository.js';

const BODY_CHUNK_BYTES = 4 * 1024 * 1024;

export interface RequestDetail extends RequestSummary {
  ip: string;
  headers: HeaderPair[];
  body: BodyView;
  response: RoomResponse;
}

@Injectable()
export class RequestsService {
  constructor(
    private readonly repository: RequestsRepository,
    private readonly audit: AuditService,
    private readonly events: EventEmitter2,
  ) {}

  async record(request: NewCapturedRequest): Promise<RequestSummary> {
    const { roomId, method, url, ip, receivedAt } = request;
    const summary = await this.repository.transaction(async (tx) => {
      if (!(await this.repository.lockRoom(roomId, tx))) {
        throw new NotFoundException('Sala não encontrada ou expirada');
      }
      const created = await this.repository.create(request, tx);
      const path = `/api/${roomId}${url.split('?', 1)[0]}`;
      await this.audit.record(
        { roomId, method, path, ip, createdAt: receivedAt },
        tx,
      );
      await this.repository.prune(roomId, ROOM_LIMITS, tx);
      return created;
    });
    this.events.emit(REQUEST_CAPTURED, {
      roomId,
      summary,
    } satisfies RequestCapturedEvent);
    return summary;
  }

  list(roomId: string): Promise<RequestSummary[]> {
    return this.repository.list(roomId);
  }

  async detail(roomId: string, id: number): Promise<RequestDetail> {
    const found = await this.repository.find(roomId, id);
    if (!found) throw new NotFoundException('Requisição não encontrada');
    const {
      preview,
      storedBytes,
      bodyTruncated,
      responseHeaders,
      responseBody,
      ...request
    } = found;
    return {
      ...request,
      body: toBodyView(preview, storedBytes, request.sizeBytes, bodyTruncated),
      response: {
        status: request.responseStatus,
        headers: responseHeaders,
        body: responseBody,
      },
    };
  }

  async body(
    roomId: string,
    id: number,
  ): Promise<{ size: number; content: Readable }> {
    const size = await this.repository.findBodySize(roomId, id);
    if (size === undefined) {
      throw new NotFoundException('Requisição não encontrada');
    }
    return { size, content: Readable.from(this.bodyChunks(roomId, id, size)) };
  }

  private async *bodyChunks(roomId: string, id: number, size: number) {
    for (let start = 0; start < size; start += BODY_CHUNK_BYTES) {
      const chunk = await this.repository.findBodyChunk(
        roomId,
        id,
        start,
        BODY_CHUNK_BYTES,
      );
      if (!chunk) throw new Error('Requisição excluída durante o download');
      yield chunk;
    }
  }
}
