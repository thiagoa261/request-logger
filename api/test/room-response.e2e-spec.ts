import type { NestExpressApplication } from '@nestjs/platform-express';
import request from 'supertest';
import { createApp } from './create-app.js';
import { createRoom, type TestRoom } from './helpers.js';

describe('Resposta da sala (e2e)', () => {
  let app: NestExpressApplication;
  let room: TestRoom;

  beforeAll(async () => {
    app = await createApp();
  });

  beforeEach(async () => {
    room = await createRoom(app);
  });

  afterAll(() => app.close());

  const valid = { status: 200, headers: [], body: '' };
  const get = ({ id, auth }: TestRoom) =>
    request(app.getHttpServer()).get(`/api/rooms/${id}/response`).set(auth);
  const put = ({ id }: TestRoom, body: object) =>
    request(app.getHttpServer()).put(`/api/rooms/${id}/response`).send(body);

  it('começa com a resposta padrão', async () => {
    const res = await get(room).expect(200);
    expect(res.body.data).toEqual({
      status: 200,
      headers: [['Content-Type', 'application/json']],
      body: '{"ok":true}',
    });
  });

  it('guarda a resposta configurada', async () => {
    const input = { status: 500, headers: [['X-Teste', '1']], body: 'erro' };
    const updated = await put(room, input).expect(200);
    expect(updated.body.data).toEqual(input);
    expect((await get(room)).body.data).toEqual(input);
  });

  it('exige o token em sala privada', async () => {
    const locked = await createRoom(app, { password: 'segredo' });
    await put(locked, valid).expect(401);
    await put(locked, valid).set(locked.auth).expect(200);
  });

  it.each([199, 600, 200.5])('recusa status %s', async (status) => {
    await put(room, { ...valid, status }).expect(400);
  });

  it.each([
    ['nome com espaço', ['X Teste', '1']],
    ['nome vazio', ['', '1']],
    ['quebra de linha no valor', ['X-Teste', 'a\r\nX-Outro: b']],
    ['caractere fora do latin1', ['X-Teste', '✓']],
  ])('recusa header com %s', async (_case, header) => {
    await put(room, { ...valid, headers: [header] }).expect(400);
  });

  it.each([
    'Content-Length',
    'transfer-encoding',
    'CONNECTION',
    'Set-Cookie',
    'content-security-policy',
    'Trailer',
    'NEL',
    'Report-To',
    'Reporting-Endpoints',
    'Clear-Site-Data',
    'Strict-Transport-Security',
    'Alt-Svc',
    'Service-Worker-Allowed',
    'X-Accel-Redirect',
    'X-Sendfile',
  ])('recusa o header %s', async (name) => {
    const res = await put(room, { ...valid, headers: [[name, '1']] });
    expect(res.status).toBe(400);
    expect(res.body.data.errors).toEqual([
      {
        path: 'headers.0.0',
        message: `O header ${name} não pode ser configurado`,
      },
    ]);
  });

  it('limita o body a 256 KiB', async () => {
    const limit = 256 * 1024;
    await put(room, { ...valid, body: 'a'.repeat(limit) }).expect(200);
    await put(room, { ...valid, body: 'a'.repeat(limit + 1) }).expect(400);
  });

  it('recusa byte nulo no body', async () => {
    await put(room, { ...valid, body: 'a\0b' }).expect(400);
  });
});
