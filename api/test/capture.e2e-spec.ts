import { randomBytes } from 'node:crypto';
import http, {
  type IncomingHttpHeaders,
  type OutgoingHttpHeaders,
} from 'node:http';
import type { AddressInfo } from 'node:net';
import { Logger } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import type { NestExpressApplication } from '@nestjs/platform-express';
import { eq } from 'drizzle-orm';
import request from 'supertest';
import { auditLogs, capturedRequests, rooms } from '../src/database/schema.js';
import { RequestsRepository } from '../src/requests/requests.repository.js';
import { RequestsService } from '../src/requests/requests.service.js';
import { createApp } from './create-app.js';
import { createRoom, dbOf, randomIp, type TestRoom } from './helpers.js';

const MiB = 1024 * 1024;

interface RawResponse {
  status: number;
  headers: IncomingHttpHeaders;
  body: string;
}

describe('Captura (e2e)', () => {
  let app: NestExpressApplication;
  let room: TestRoom;

  beforeAll(async () => {
    app = await createApp();
  });

  beforeEach(async () => {
    room = await createRoom(app);
  });

  afterAll(() => app.close());

  const send = (
    path: string,
    {
      method = 'POST',
      headers = {},
      body,
    }: {
      method?: string;
      headers?: OutgoingHttpHeaders;
      body?: string | Buffer;
    } = {},
  ) =>
    new Promise<RawResponse>((resolve, reject) => {
      const { port } = app.getHttpServer().address() as AddressInfo;
      const req = http.request(
        {
          port,
          host: '127.0.0.1',
          path: `/api/${path}`,
          method,
          headers: { 'X-Forwarded-For': randomIp(), ...headers },
        },
        (res) => {
          const chunks: Buffer[] = [];
          res.on('data', (chunk: Buffer) => chunks.push(chunk));
          res.on('end', () =>
            resolve({
              status: res.statusCode!,
              headers: res.headers,
              body: Buffer.concat(chunks).toString(),
            }),
          );
        },
      );
      req.on('error', reject);
      req.end(body);
    });

  const get = (path: string, target = room) =>
    request(app.getHttpServer())
      .get(`/api/rooms/${target.id}/requests${path}`)
      .set(target.auth);
  const list = async () => (await get('').expect(200)).body.data;
  const last = async () => {
    const [summary] = await list();
    return (await get(`/${summary.id}`).expect(200)).body.data;
  };
  const configure = (response: object) =>
    request(app.getHttpServer())
      .put(`/api/rooms/${room.id}/response`)
      .send({ status: 200, headers: [], body: '', ...response })
      .expect(200);

  it('devolve a resposta da sala e registra o que chegou', async () => {
    const res = await send(`${room.id}/pedidos/1?x=a%20b`, {
      headers: { 'Content-Type': 'application/json' },
      body: '{"a":1}',
    });
    expect(res).toMatchObject({ status: 200, body: '{"ok":true}' });
    expect(res.headers['content-type']).toBe('application/json');
    expect(Object.keys(res.headers).join()).not.toContain('ratelimit');

    const detail = await last();
    expect(detail).toMatchObject({
      method: 'POST',
      url: '/pedidos/1?x=a%20b',
      sizeBytes: 7,
      responseStatus: 200,
      body: { encoding: 'utf8', content: '{"a":1}' },
      response: { status: 200, body: '{"ok":true}' },
    });
    expect(detail.response.headers).toContainEqual([
      'Content-Type',
      'application/json',
    ]);
    expect(Math.abs(Date.now() - Date.parse(detail.receivedAt))).toBeLessThan(
      5000,
    );
  });

  it.each([
    ['', '/'],
    ['/', '/'],
    ['?a=1', '/?a=1'],
    ['/100%', '/100%'],
    ['/a//b/', '/a//b/'],
  ])('registra a URL %j como %j', async (suffix, url) => {
    expect(await send(room.id + suffix)).toMatchObject({ status: 200 });
    expect((await last()).url).toBe(url);
  });

  it('registra os headers como chegaram, sem esconder nada', async () => {
    await send(room.id, {
      headers: { Authorization: 'Bearer abc', 'X-RePeTe': ['1', '2'] },
    });
    const { headers } = await last();
    expect(headers).toContainEqual(['Authorization', 'Bearer abc']);
    expect(headers.filter(([name]: string[]) => name === 'X-RePeTe')).toEqual([
      ['X-RePeTe', '1'],
      ['X-RePeTe', '2'],
    ]);
  });

  it('registra JSON quebrado sem recusar', async () => {
    const res = await send(room.id, {
      headers: { 'Content-Type': 'application/json' },
      body: '{"a":',
    });
    expect(res.status).toBe(200);
    expect((await last()).body.content).toBe('{"a":');
  });

  it('registra body binário e body vazio', async () => {
    const bytes = Buffer.from([0x00, 0xff, 0x10]);
    await send(room.id, { body: bytes });
    expect((await last()).body).toMatchObject({
      encoding: 'base64',
      content: bytes.toString('base64'),
    });

    await send(room.id);
    expect((await last()).body).toMatchObject({ content: '', sizeBytes: 0 });
  });

  it('guarda body grande inteiro e mostra só a prévia', async () => {
    const body = Buffer.from(randomBytes(5 * MiB).toString('hex'));
    expect((await send(room.id, { body })).status).toBe(200);

    const detail = await last();
    expect(detail.body).toMatchObject({
      partial: true,
      truncated: false,
      sizeBytes: 10 * MiB,
    });
    expect(detail.body.content).toHaveLength(5 * MiB);

    const file = await get(`/${detail.id}/body`).buffer(true).expect(200);
    expect(file.headers['content-type']).toBe('application/octet-stream');
    expect(file.headers['content-disposition']).toContain('attachment');
    expect(body.equals(file.body as Buffer)).toBe(true);
  });

  it('trunca o que passa do limite e ainda responde', async () => {
    const config = app.get(ConfigService);
    const original = config.get('MAX_BODY_BYTES');
    config.set('MAX_BODY_BYTES', MiB);
    try {
      const res = await send(room.id, { body: Buffer.alloc(MiB + 1, 'a') });
      expect(res.status).toBe(200);
    } finally {
      config.set('MAX_BODY_BYTES', original);
    }
    expect((await last()).body).toMatchObject({
      truncated: true,
      sizeBytes: MiB + 1,
    });
  });

  it.each(['GET', 'PUT', 'PATCH', 'DELETE', 'HEAD', 'OPTIONS'])(
    'registra %s e devolve a resposta da sala',
    async (method) => {
      await configure({ status: 418, body: 'bule' });
      const res = await send(room.id, { method });
      expect(res.status).toBe(418);
      expect(res.body).toBe(method === 'HEAD' ? '' : 'bule');
      expect(await last()).toMatchObject({ method, responseStatus: 418 });
    },
  );

  it('responde o preflight do navegador sem registrar', async () => {
    await configure({ status: 500 });
    const res = await send(room.id, {
      method: 'OPTIONS',
      headers: {
        Origin: 'https://exemplo.com',
        'Access-Control-Request-Method': 'POST',
        'Access-Control-Request-Headers': 'x-teste',
      },
    });
    expect(res.status).toBe(204);
    expect(res.headers).toMatchObject({
      'access-control-allow-origin': 'https://exemplo.com',
      'access-control-allow-headers': 'x-teste',
    });
    expect(await list()).toEqual([]);
  });

  it('não envia body quando o status não permite', async () => {
    await configure({ status: 204, body: 'ignorado' });
    expect(await send(room.id)).toMatchObject({ status: 204, body: '' });
    expect((await last()).response).toMatchObject({ status: 204, body: '' });
  });

  it('mantém a resposta enviada na época', async () => {
    await configure({ status: 500, headers: [['X-Teste', '1']], body: 'erro' });
    const res = await send(room.id);
    expect(res).toMatchObject({ status: 500, body: 'erro' });
    expect(res.headers['x-teste']).toBe('1');

    await configure({ status: 200, body: 'novo' });
    const { response } = await last();
    expect(response).toMatchObject({ status: 500, body: 'erro' });
    expect(response.headers).toContainEqual(['X-Teste', '1']);
  });

  it('isola a resposta da origem do app', async () => {
    await configure({
      headers: [['Content-Type', 'text/html']],
      body: '<script>alert(1)</script>',
    });
    const res = await send(room.id, { method: 'GET' });
    expect(res.headers['content-security-policy']).toBe('sandbox');
  });

  it('audita método, caminho e IP, e mantém o registro sem a sala', async () => {
    const ip = randomIp();
    await send(`${room.id}/pedidos/1?token=abc`, {
      headers: { 'X-Forwarded-For': ip },
    });
    await request(app.getHttpServer())
      .delete(`/api/rooms/${room.id}`)
      .expect(200);

    const db = dbOf(app);
    const logs = await db
      .select()
      .from(auditLogs)
      .where(eq(auditLogs.roomId, room.id));
    expect(logs).toEqual([
      {
        id: expect.any(Number),
        roomId: room.id,
        method: 'POST',
        path: `/api/${room.id}/pedidos/1`,
        ip,
        createdAt: expect.any(Date),
      },
    ]);
    const captured = await db
      .select({ id: capturedRequests.id })
      .from(capturedRequests)
      .where(eq(capturedRequests.roomId, room.id));
    expect(captured).toEqual([]);
  });

  it('responde 404 para sala inexistente ou vencida', async () => {
    const missing = await send('aaaaaaaaaaaaaaaa');
    expect(missing.status).toBe(404);
    expect(JSON.parse(missing.body)).toEqual({
      status: 404,
      message: 'Sala não encontrada ou expirada',
      data: null,
    });

    await dbOf(app)
      .update(rooms)
      .set({ expiresAt: new Date(Date.now() - 1) })
      .where(eq(rooms.id, room.id));
    expect((await send(room.id)).status).toBe(404);
  });

  it('guarda no máximo 500 requisições, removendo a mais antiga', async () => {
    const db = dbOf(app);
    const inserted = await db
      .insert(capturedRequests)
      .values(
        Array.from({ length: 500 }, (_, i) => ({
          roomId: room.id,
          method: 'GET',
          url: `/${i}`,
          ip: '127.0.0.1',
          headers: [],
          body: Buffer.alloc(0),
          bodySize: 0,
          bodyTruncated: false,
          responseStatus: 200,
          responseHeaders: [],
          responseBody: '',
          receivedAt: new Date(),
        })),
      )
      .returning({ id: capturedRequests.id });
    await send(`${room.id}/nova`);

    const requests = await list();
    expect(requests).toHaveLength(500);
    expect(requests[0].url).toBe('/nova');
    expect(requests.at(-1).id).toBe(inserted[1]!.id);
  });

  it('respeita o total de bytes e mantém a mais recente', async () => {
    for (const path of ['a', 'b', 'c'])
      await send(`${room.id}/${path}`, { body: Buffer.alloc(100, 'x') });
    const repository = app.get(RequestsRepository);

    await repository.prune(room.id, { requests: 500, bytes: 250 });
    expect((await list()).map(({ url }: { url: string }) => url)).toEqual([
      '/c',
      '/b',
    ]);

    await repository.prune(room.id, { requests: 500, bytes: 10 });
    expect((await list()).map(({ url }: { url: string }) => url)).toEqual([
      '/c',
    ]);
  });

  it('registra requisições simultâneas sem perder nenhuma', async () => {
    const responses = await Promise.all(
      Array.from({ length: 30 }, (_, i) => send(`${room.id}/${i}`)),
    );
    expect(responses.every(({ status }) => status === 200)).toBe(true);
    expect(await list()).toHaveLength(30);
  });

  it('ignora envio interrompido sem acusar erro interno', async () => {
    const logError = vi.spyOn(Logger.prototype, 'error');
    const { port } = app.getHttpServer().address() as AddressInfo;
    await new Promise<void>((resolve) => {
      const req = http.request({
        port,
        host: '127.0.0.1',
        path: `/api/${room.id}`,
        method: 'POST',
        headers: { 'Content-Length': 1000 },
      });
      req.on('error', () => resolve());
      req.write('começo', () => setTimeout(() => req.destroy(), 100));
      req.on('close', resolve);
    });
    await new Promise((resolve) => setTimeout(resolve, 200));

    expect(logError).not.toHaveBeenCalled();
    logError.mockRestore();
    expect(await list()).toEqual([]);
  });

  it('não mistura a resposta da sala com um 404 durante a captura', async () => {
    await configure({ headers: [['Content-Encoding', 'gzip']], body: 'x' });
    const lockRoom = vi
      .spyOn(app.get(RequestsRepository), 'lockRoom')
      .mockResolvedValueOnce(false);
    const res = await send(room.id);
    lockRoom.mockRestore();

    expect(res.status).toBe(404);
    expect(res.headers['content-encoding']).toBeUndefined();
    expect(JSON.parse(res.body).status).toBe(404);
  });

  it('não entrega requisição de outra sala', async () => {
    await send(room.id);
    const { id } = await last();
    const other = await createRoom(app);
    await get(`/${id}`, other).expect(404);
    await get(`/${id}/body`, other).expect(404);
    await get('/abc').expect(400);
  });

  it('protege o histórico da sala privada, mas aceita envios', async () => {
    const locked = await createRoom(app, { password: 'segredo' });
    expect((await send(locked.id)).status).toBe(200);

    const [summary] = (await get('', locked).expect(200)).body.data;
    const anonymous = { ...locked, auth: {} };
    await get('', anonymous).expect(401);
    await get(`/${summary.id}`, anonymous).expect(401);
    await get(`/${summary.id}/body`, anonymous).expect(401);
  });

  it('registra requisição que pede upgrade de protocolo', async () => {
    const res = await send(room.id, {
      headers: {
        Connection: 'Upgrade, HTTP2-Settings',
        Upgrade: 'h2c',
        'HTTP2-Settings': 'AAMAAABkAAQAoAAAAAIAAAAA',
      },
      body: 'oi',
    });
    expect(res.status).toBe(200);
    const detail = await last();
    expect(detail.body.content).toBe('oi');
    expect(detail.headers).toContainEqual(['Upgrade', 'h2c']);
  });

  it('lê o body do banco em partes', async () => {
    const body = randomBytes(9 * MiB);
    await send(room.id, { body });
    const { id } = await last();

    const { size, content } = await app.get(RequestsService).body(room.id, id);
    const chunks: Buffer[] = [];
    for await (const chunk of content) chunks.push(chunk as Buffer);
    expect(size).toBe(body.length);
    expect(Math.max(...chunks.map(({ length }) => length))).toBeLessThanOrEqual(
      4 * MiB,
    );
    expect(body.equals(Buffer.concat(chunks))).toBe(true);
  });

  it('limita downloads de body por IP', async () => {
    await send(room.id, { body: 'oi' });
    const { id } = await last();
    const ip = randomIp();
    const download = () => get(`/${id}/body`).set('X-Forwarded-For', ip);

    for (let i = 0; i < 30; i++) await download().expect(200);
    await download().expect(429);
  });

  it('recusa com 503 quando um IP já ocupa a memória de recebimento', async () => {
    const config = app.get(ConfigService);
    const original = config.get('MAX_BODY_BYTES');
    config.set('MAX_BODY_BYTES', MiB);
    const ip = randomIp();
    const { port } = app.getHttpServer().address() as AddressInfo;
    const slowUpload = () => {
      const req = http.request({
        port,
        host: '127.0.0.1',
        path: `/api/${room.id}`,
        method: 'POST',
        headers: { 'X-Forwarded-For': ip, 'Content-Length': MiB },
      });
      const status = new Promise<number>((resolve, reject) => {
        req.on('error', reject);
        req.on('response', (res) => {
          res.resume();
          resolve(res.statusCode!);
        });
      });
      req.write(Buffer.alloc(MiB - 1));
      return { status, finish: () => req.end('x') };
    };
    const small = (from: string) =>
      send(room.id, { headers: { 'X-Forwarded-For': from }, body: 'pequeno' });

    try {
      const uploads = [slowUpload(), slowUpload(), slowUpload()];
      await new Promise((resolve) => setTimeout(resolve, 300));

      expect((await small(ip)).status).toBe(503);
      expect((await small(randomIp())).status).toBe(200);

      uploads.forEach(({ finish }) => finish());
      expect(await Promise.all(uploads.map(({ status }) => status))).toEqual([
        200, 200, 200,
      ]);
      expect((await small(ip)).status).toBe(200);
    } finally {
      config.set('MAX_BODY_BYTES', original);
    }
  });
});
