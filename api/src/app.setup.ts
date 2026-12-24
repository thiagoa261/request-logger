import type { IncomingMessage } from 'node:http';
import { ConfigService } from '@nestjs/config';
import { Reflector } from '@nestjs/core';
import type { NestExpressApplication } from '@nestjs/platform-express';
import type { Request } from 'express';
import { routeToRoom } from './capture/capture-url.js';
import { AllExceptionsFilter } from './common/exception.filter.js';
import { jsonBody } from './common/json-body.js';
import { ResponseInterceptor } from './common/response.interceptor.js';
import { createValidationPipe } from './common/validation.js';
import type { Env } from './config/env.js';

const isPreflight = (req: Request) =>
  req.method === 'OPTIONS' &&
  req.headers['access-control-request-method'] !== undefined;

export function setupApp(app: NestExpressApplication): void {
  const config = app.get<ConfigService<Env, true>>(ConfigService);

  app.set('trust proxy', config.get('TRUST_PROXY', { infer: true }));
  app.disable('x-powered-by');

  // Só o Socket.IO faz upgrade: nas outras rotas a conexão cairia sem resposta.
  Object.assign(app.getHttpServer(), {
    shouldUpgradeCallback: (req: IncomingMessage) =>
      req.url?.startsWith('/api/socket.io') ?? false,
  });

  app.enableCors((req: Request, callback) =>
    callback(null, {
      origin: true,
      credentials: true,
      // Um OPTIONS enviado de propósito segue até a captura.
      preflightContinue: !isPreflight(req),
    }),
  );
  // Só a API de salas interpreta JSON: a captura precisa do body intacto.
  app.use('/api/rooms', ...jsonBody());
  app.use(routeToRoom);

  app.useGlobalPipes(createValidationPipe());
  app.useGlobalInterceptors(new ResponseInterceptor(app.get(Reflector)));
  app.useGlobalFilters(new AllExceptionsFilter());
  app.enableShutdownHooks();
}
