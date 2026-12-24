import { Injectable } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import type { Request, Response } from 'express';
import type { Env } from '../config/env.js';
import type { HeaderPair, Room } from '../database/schema.js';
import { RequestsService } from '../requests/requests.service.js';
import { RoomsService } from '../rooms/rooms.service.js';
import { capturedUrl } from './capture-url.js';
import { readBody, type ReceivedBody } from './read-body.js';
import {
  type MemoryReservation,
  ReceivingMemory,
  receivingMemoryFull,
} from './receiving-memory.js';

const STATUSES_WITHOUT_BODY = new Set([204, 205, 304]);

const pairHeaders = (raw: string[]): HeaderPair[] =>
  Array.from({ length: raw.length / 2 }, (_, i) => [
    raw[i * 2]!,
    raw[i * 2 + 1]!,
  ]);

@Injectable()
export class CaptureService {
  constructor(
    private readonly rooms: RoomsService,
    private readonly requests: RequestsService,
    private readonly config: ConfigService<Env, true>,
    private readonly memory: ReceivingMemory,
  ) {}

  async capture(roomId: string, req: Request, res: Response): Promise<void> {
    const receivedAt = new Date();
    const ip = (req.ip ?? '').replace(/^::ffff:/, '');
    const room = await this.rooms.findActive(roomId);
    const reservation = this.memory.reserve(ip);
    try {
      const received = await this.receive(req, reservation);
      if (!received) return;
      if (received.refused) throw receivingMemoryFull();
      await this.reply(room, received, { ip, receivedAt }, req, res);
    } finally {
      reservation.release();
    }
  }

  private async reply(
    room: Room,
    received: ReceivedBody,
    { ip, receivedAt }: { ip: string; receivedAt: Date },
    req: Request,
    res: Response,
  ): Promise<void> {
    const responseBody = this.prepareResponse(room, req, res);

    const record = this.requests.record({
      roomId: room.id,
      method: req.method,
      url: capturedUrl(req.originalUrl),
      ip,
      headers: pairHeaders(req.rawHeaders),
      body: received.body,
      bodySize: received.size,
      bodyTruncated: received.truncated,
      responseStatus: room.responseStatus,
      responseHeaders: this.headersOf(res),
      responseBody,
      receivedAt,
    });
    try {
      await record;
    } catch (error) {
      for (const [name] of room.responseHeaders) res.removeHeader(name);
      throw error;
    }
    res.end(responseBody);
  }

  /** Devolve `undefined` se o cliente desistiu no meio do envio. */
  private async receive(
    req: Request,
    reservation: MemoryReservation,
  ): Promise<ReceivedBody | undefined> {
    try {
      return await readBody(
        req,
        this.config.get('MAX_BODY_BYTES', { infer: true }),
        (bytes) => reservation.add(bytes),
      );
    } catch (error) {
      if (!req.complete) return undefined;
      throw error;
    }
  }

  /** Aplica status e headers da sala e devolve o body que será enviado. */
  private prepareResponse(room: Room, req: Request, res: Response): string {
    const hasBody = !STATUSES_WITHOUT_BODY.has(room.responseStatus);
    const body = hasBody ? room.responseBody : '';

    res.statusCode = room.responseStatus;
    for (const [name] of room.responseHeaders) res.removeHeader(name);
    for (const [name, value] of room.responseHeaders) {
      res.appendHeader(name, value);
    }
    // A resposta é escrita por qualquer pessoa: não pode agir como o app.
    res.setHeader('Content-Security-Policy', 'sandbox');
    if (hasBody) res.setHeader('Content-Length', Buffer.byteLength(body));

    return req.method === 'HEAD' ? '' : body;
  }

  private headersOf(res: Response): HeaderPair[] {
    // Ausente dos tipos do Node para respostas; preserva a caixa dos nomes.
    const raw = res as Response & { getRawHeaderNames(): string[] };
    return raw
      .getRawHeaderNames()
      .flatMap((name) =>
        [res.getHeader(name) ?? []]
          .flat()
          .map((value): HeaderPair => [name, String(value)]),
      );
  }
}
