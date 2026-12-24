import type { NestExpressApplication } from '@nestjs/platform-express';
import { eq } from 'drizzle-orm';
import request from 'supertest';
import { rooms } from '../src/database/schema.js';
import { createApp } from './create-app.js';
import { createRoom, dbOf, randomIp } from './helpers.js';

describe('Salas (e2e)', () => {
  let app: NestExpressApplication;

  beforeAll(async () => {
    app = await createApp();
  });

  afterAll(() => app.close());

  const http = () => request(app.getHttpServer());
  const post = (body: object) =>
    http().post('/api/rooms').set('X-Forwarded-For', randomIp()).send(body);
  const enter = (id: string, password: string, ip = randomIp()) =>
    http()
      .post(`/api/rooms/${id}/access`)
      .set('X-Forwarded-For', ip)
      .send({ password });

  it('cria uma sala pública com a duração pedida', async () => {
    const res = await post({ durationMinutes: 60 }).expect(201);
    const { room, accessToken } = res.body.data;

    expect(room.id).toMatch(/^[a-z0-9]{16}$/);
    expect(room.isPrivate).toBe(false);
    expect(Date.parse(room.expiresAt) - Date.parse(room.createdAt)).toBe(
      60 * 60_000,
    );
    expect(accessToken).toBeNull();
  });

  it.each([4, 301, 10.5])(
    'recusa duração de %s minutos',
    async (durationMinutes) => {
      await post({ durationMinutes }).expect(400);
    },
  );

  it('aceita os limites de 5 e 300 minutos', async () => {
    await post({ durationMinutes: 5 }).expect(201);
    await post({ durationMinutes: 300 }).expect(201);
  });

  it('recusa senha curta', async () => {
    await post({ durationMinutes: 60, password: '123' }).expect(400);
  });

  it('cria sala privada sem expor o hash da senha', async () => {
    const created = await post({
      durationMinutes: 60,
      password: 'segredo',
    }).expect(201);
    const { room } = created.body.data;
    const fetched = await http().get(`/api/rooms/${room.id}`).expect(200);

    expect(fetched.body.data).toEqual(room);
    expect(room.isPrivate).toBe(true);
    expect(created.text + fetched.text).not.toMatch(/hash/i);
  });

  it('troca a senha correta por um token e recusa a errada', async () => {
    const room = await createRoom(app, { password: 'segredo' });

    await enter(room.id, 'errada').expect(401);
    const res = await enter(room.id, 'segredo').expect(200);

    await http()
      .get(`/api/rooms/${room.id}/response`)
      .set('Authorization', `Bearer ${res.body.data.accessToken}`)
      .expect(200);
  });

  it('exige o token da própria sala privada', async () => {
    const room = await createRoom(app, { password: 'segredo' });
    const other = await createRoom(app, { password: 'segredo' });
    const url = `/api/rooms/${room.id}/response`;

    await http().get(url).expect(401);
    await http().get(url).set(other.auth).expect(401);
    await http().get(url).set('Authorization', 'Bearer lixo').expect(401);
    await http().get(url).set(room.auth).expect(200);
  });

  it('só exclui sala privada com o token dela', async () => {
    const room = await createRoom(app, { password: 'segredo' });
    const other = await createRoom(app, { password: 'segredo' });
    const url = `/api/rooms/${room.id}`;

    await http().delete(url).expect(401);
    await http().delete(url).set(other.auth).expect(401);
    const res = await http().delete(url).set(room.auth).expect(200);
    expect(res.body.data).toBeNull();
    await http().get(url).expect(404);
  });

  it('exclui sala pública sem token', async () => {
    const room = await createRoom(app);
    await http().delete(`/api/rooms/${room.id}`).expect(200);
    await http().get(`/api/rooms/${room.id}`).expect(404);
  });

  it('trata como inexistente a sala vencida que ainda está no banco', async () => {
    const room = await createRoom(app);
    await dbOf(app)
      .update(rooms)
      .set({ expiresAt: new Date(Date.now() - 1) })
      .where(eq(rooms.id, room.id));

    await http().get(`/api/rooms/${room.id}`).expect(404);
    await http().get(`/api/rooms/${room.id}/response`).expect(404);
  });

  it('responde 404 para IDs malformados', async () => {
    await http().get('/api/rooms/%00').expect(404);
    await http().get('/api/rooms/nao-existe').expect(404);
  });

  it('limita as tentativas de senha por IP', async () => {
    const room = await createRoom(app, { password: 'segredo' });
    const ip = randomIp();
    for (let i = 0; i < 5; i++) await enter(room.id, 'errada', ip).expect(401);
    await enter(room.id, 'segredo', ip).expect(429);
  });
});
