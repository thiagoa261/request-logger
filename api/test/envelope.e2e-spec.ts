import { Controller, Get, NotFoundException, Query } from '@nestjs/common';
import type { NestExpressApplication } from '@nestjs/platform-express';
import request from 'supertest';
import { z } from 'zod';
import { ResponseMessage } from '../src/common/response-message.decorator.js';
import { createApp } from './create-app.js';

const querySchema = z.object({ idade: z.coerce.number().int() });

@Controller('teste')
class EnvelopeController {
  @Get('sucesso')
  @ResponseMessage('Feito')
  success() {
    return { a: 1 };
  }

  @Get('ausente')
  missing() {
    throw new NotFoundException('Sala não encontrada');
  }

  @Get('validacao')
  validation(
    @Query({ schema: querySchema }) query: z.infer<typeof querySchema>,
  ) {
    return query;
  }

  @Get('erro')
  failure() {
    throw new Error('segredo');
  }
}

describe('Resposta padronizada (e2e)', () => {
  let app: NestExpressApplication;

  beforeAll(async () => {
    app = await createApp([EnvelopeController]);
  });

  afterAll(() => app.close());

  const get = (path: string) => request(app.getHttpServer()).get(path);

  it('envolve o sucesso', async () => {
    const res = await get('/teste/sucesso').expect(200);
    expect(res.body).toEqual({ status: 200, message: 'Feito', data: { a: 1 } });
  });

  it('envolve exceções HTTP', async () => {
    const res = await get('/teste/ausente').expect(404);
    expect(res.body).toEqual({
      status: 404,
      message: 'Sala não encontrada',
      data: null,
    });
  });

  it('lista os erros de validação', async () => {
    const res = await get('/teste/validacao?idade=abc').expect(400);
    expect(res.body).toEqual({
      status: 400,
      message: 'Dados inválidos',
      data: { errors: [{ path: 'idade', message: expect.any(String) }] },
    });
  });

  it('não vaza detalhes de erros internos', async () => {
    const res = await get('/teste/erro').expect(500);
    expect(res.body).toEqual({
      status: 500,
      message: 'Erro interno',
      data: null,
    });
    expect(res.text).not.toContain('segredo');
  });

  it('envolve rota inexistente', async () => {
    const res = await get('/nao-existe').expect(404);
    expect(res.body).toEqual({
      status: 404,
      message: 'Rota não encontrada',
      data: null,
    });
  });

  it('envolve JSON malformado enviado à API de salas', async () => {
    const res = await request(app.getHttpServer())
      .post('/api/rooms')
      .set('Content-Type', 'application/json')
      .send('{"a":')
      .expect(400);
    expect(res.body).toEqual({
      status: 400,
      message: 'JSON inválido',
      data: null,
    });
  });

  it('não anuncia o framework', async () => {
    const res = await get('/teste/sucesso');
    expect(res.headers['x-powered-by']).toBeUndefined();
  });
});
