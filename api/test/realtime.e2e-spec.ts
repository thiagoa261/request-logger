import type { AddressInfo } from 'node:net';
import type { NestExpressApplication } from '@nestjs/platform-express';
import { eq, inArray } from 'drizzle-orm';
import { io, type Socket } from 'socket.io-client';
import request from 'supertest';
import { AuditService } from '../src/audit/audit.service.js';
import { auditLogs, capturedRequests, rooms } from '../src/database/schema.js';
import { RoomsCleanupService } from '../src/rooms/rooms-cleanup.service.js';
import { createApp } from './create-app.js';
import { createRoom, dbOf, randomIp, type TestRoom } from './helpers.js';

const DAY = 24 * 60 * 60_000;

describe('Tempo real e expiração (e2e)', () => {
  let app: NestExpressApplication;
  const sockets: Socket[] = [];

  beforeAll(async () => {
    app = await createApp();
  });

  afterEach(() => {
    for (const socket of sockets.splice(0)) socket.disconnect();
  });

  afterAll(() => app.close());

  const open = (auth: object) => {
    const { port } = app.getHttpServer().address() as AddressInfo;
    const socket = io(`http://127.0.0.1:${port}`, {
      path: '/api/socket.io',
      auth,
      reconnection: false,
    });
    sockets.push(socket);
    return socket;
  };
  const once = <T = unknown>(socket: Socket, event: string) =>
    new Promise<T>((resolve) => socket.once(event, resolve));
  const connect = async ({ id, accessToken }: TestRoom) => {
    const socket = open({ roomId: id, accessToken });
    await once(socket, 'connect');
    return socket;
  };
  const capture = ({ id }: TestRoom) =>
    request(app.getHttpServer())
      .post(`/api/${id}`)
      .set('X-Forwarded-For', randomIp())
      .send('oi')
      .expect(200);

  it('avisa só os clientes da sala, com o resumo da listagem', async () => {
    const room = await createRoom(app, { password: 'segredo' });
    const other = await createRoom(app);
    const socket = await connect(room);
    const otherSocket = await connect(other);
    const leaked = vi.fn();
    otherSocket.on('request:captured', leaked);

    const received = once(socket, 'request:captured');
    await capture(room);
    const list = await request(app.getHttpServer())
      .get(`/api/rooms/${room.id}/requests`)
      .set(room.auth);
    expect(await received).toEqual(list.body.data[0]);

    const own = once(otherSocket, 'request:captured');
    await capture(other);
    await own;
    expect(leaked).toHaveBeenCalledTimes(1);
  });

  it('recusa quem não tem acesso', async () => {
    const room = await createRoom(app, { password: 'segredo' });
    for (const auth of [
      {},
      { roomId: 'aaaaaaaaaaaaaaaa' },
      { roomId: ['x'] },
      { roomId: room.id },
      { roomId: room.id, accessToken: 'lixo' },
      { roomId: room.id, accessToken: { a: 1 } },
    ]) {
      expect(await once(open(auth), 'connect_error')).toBeInstanceOf(Error);
    }
  });

  it('avisa e desconecta quando a sala é excluída', async () => {
    const room = await createRoom(app);
    const socket = await connect(room);
    const closed = once(socket, 'room:closed');
    const disconnected = once(socket, 'disconnect');

    await request(app.getHttpServer())
      .delete(`/api/rooms/${room.id}`)
      .expect(200);
    await closed;
    await disconnected;
  });

  it('apaga as salas vencidas, preservando as ativas e a auditoria', async () => {
    const expired = await createRoom(app);
    const active = await createRoom(app);
    await capture(expired);
    await capture(active);
    const closed = once(await connect(expired), 'room:closed');
    const db = dbOf(app);
    await db
      .update(rooms)
      .set({ expiresAt: new Date(Date.now() - 1) })
      .where(eq(rooms.id, expired.id));

    await app.get(RoomsCleanupService).removeExpired();
    await closed;

    const ids = [expired.id, active.id];
    const remaining = await db
      .select({ id: rooms.id })
      .from(rooms)
      .where(inArray(rooms.id, ids));
    expect(remaining).toEqual([{ id: active.id }]);
    const requests = await db
      .select({ roomId: capturedRequests.roomId })
      .from(capturedRequests)
      .where(inArray(capturedRequests.roomId, ids));
    expect(requests).toEqual([{ roomId: active.id }]);
    const logs = await db
      .select({ roomId: auditLogs.roomId })
      .from(auditLogs)
      .where(inArray(auditLogs.roomId, ids));
    expect(logs).toHaveLength(2);
  });

  it('apaga registros de auditoria com mais de 30 dias', async () => {
    const { id: roomId } = await createRoom(app);
    const db = dbOf(app);
    const entry = (age: number, path: string) => ({
      roomId,
      method: 'GET',
      path,
      ip: '127.0.0.1',
      createdAt: new Date(Date.now() - age),
    });
    await db
      .insert(auditLogs)
      .values([
        entry(30 * DAY + 60_000, '/antigo'),
        entry(30 * DAY - 60_000, '/recente'),
      ]);

    await app.get(AuditService).removeOld();

    const logs = await db
      .select({ path: auditLogs.path })
      .from(auditLogs)
      .where(eq(auditLogs.roomId, roomId));
    expect(logs).toEqual([{ path: '/recente' }]);
  });
});
