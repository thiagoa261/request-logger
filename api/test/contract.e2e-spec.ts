import type { AddressInfo } from 'node:net';
import type { NestExpressApplication } from '@nestjs/platform-express';
import { io } from 'socket.io-client';
import request from 'supertest';
import { z } from 'zod';
import {
  createdRoomSchema,
  envelopeSchema,
  errorDataSchema,
  requestDetailSchema,
  requestSummarySchema,
  roomAccessSchema,
  roomResponseSchema,
  roomViewSchema,
} from '../../app/app/types/api.js';
import { createApp } from './create-app.js';

describe('Contrato com o app (e2e)', () => {
  let app: NestExpressApplication;
  let roomUrl: string;
  let captureUrl: string;
  let auth: Record<string, string>;
  let roomId: string;
  let accessToken: string;

  beforeAll(async () => {
    app = await createApp();
    const res = await request(app.getHttpServer())
      .post('/api/rooms')
      .send({ durationMinutes: 60, password: 'segredo' })
      .expect(201);
    const { data } = envelopeSchema(createdRoomSchema).parse(res.body);
    roomId = data.room.id;
    accessToken = data.accessToken!;
    auth = { Authorization: `Bearer ${accessToken}` };
    roomUrl = `/api/rooms/${roomId}`;
    captureUrl = `/api/${roomId}`;
  });

  afterAll(() => app.close());

  const http = () => request(app.getHttpServer());

  it('consulta da sala', async () => {
    const res = await http().get(roomUrl).expect(200);
    envelopeSchema(roomViewSchema).parse(res.body);
  });

  it('acesso com senha', async () => {
    const res = await http()
      .post(`${roomUrl}/access`)
      .send({ password: 'segredo' })
      .expect(200);
    envelopeSchema(roomAccessSchema).parse(res.body);
  });

  it('leitura e alteração da resposta', async () => {
    const url = `${roomUrl}/response`;
    const read = await http().get(url).set(auth).expect(200);
    const { data } = envelopeSchema(roomResponseSchema).parse(read.body);
    const updated = await http().put(url).set(auth).send(data).expect(200);
    envelopeSchema(roomResponseSchema).parse(updated.body);
  });

  it('listagem, detalhe e evento em tempo real', async () => {
    const { port } = app.getHttpServer().address() as AddressInfo;
    const socket = io(`http://127.0.0.1:${port}`, {
      path: '/api/socket.io',
      auth: { roomId, accessToken },
    });
    try {
      await new Promise<void>((resolve) => socket.once('connect', resolve));
      const event = new Promise((resolve) =>
        socket.once('request:captured', resolve),
      );
      await http().post(captureUrl).send({ a: 1 }).expect(200);
      requestSummarySchema.parse(await event);
    } finally {
      socket.disconnect();
    }

    const list = await http().get(`${roomUrl}/requests`).set(auth).expect(200);
    const { data } = envelopeSchema(z.array(requestSummarySchema)).parse(
      list.body,
    );
    expect(data).toHaveLength(1);

    const detail = await http()
      .get(`${roomUrl}/requests/${data[0]!.id}`)
      .set(auth)
      .expect(200);
    envelopeSchema(requestDetailSchema).parse(detail.body);
  });

  it('erros', async () => {
    const missing = await http().get('/api/rooms/nao-existe').expect(404);
    envelopeSchema(errorDataSchema).parse(missing.body);
    const invalid = await http().post('/api/rooms').send({}).expect(400);
    const { data } = envelopeSchema(errorDataSchema).parse(invalid.body);
    expect(data?.errors).toHaveLength(1);
  });
});
