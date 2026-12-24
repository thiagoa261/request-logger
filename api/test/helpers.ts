import { randomInt } from 'node:crypto';
import { getDrizzleToken } from '@nestjs/drizzle';
import type { NestExpressApplication } from '@nestjs/platform-express';
import type { NodePgDatabase } from 'drizzle-orm/node-postgres';
import request from 'supertest';

export const randomIp = () =>
  `10.${randomInt(256)}.${randomInt(256)}.${randomInt(256)}`;

export const dbOf = (app: NestExpressApplication) =>
  app.get<NodePgDatabase>(getDrizzleToken());

export interface TestRoom {
  id: string;
  accessToken: string | null;
  auth: Record<string, string>;
}

export async function createRoom(
  app: NestExpressApplication,
  body: object = {},
): Promise<TestRoom> {
  const res = await request(app.getHttpServer())
    .post('/api/rooms')
    .set('X-Forwarded-For', randomIp())
    .send({ durationMinutes: 60, ...body })
    .expect(201);
  const { room, accessToken } = res.body.data;
  return {
    id: room.id,
    accessToken,
    auth: accessToken ? { Authorization: `Bearer ${accessToken}` } : {},
  };
}
