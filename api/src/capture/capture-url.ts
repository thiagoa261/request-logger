import type { RequestHandler } from 'express';

const CAPTURE_PATH = /^(\/api\/(?!rooms(?:[/?]|$))[^/?]+)(.*)$/is;

/**
 * Encaminha qualquer subcaminho para a rota da sala. O Express recusaria com
 * 400 um caminho com `%` malformado, e ele precisa ser registrado como chegou.
 */
export const routeToRoom: RequestHandler = (req, _res, next) => {
  req.url = req.url.replace(CAPTURE_PATH, '$1');
  next();
};

/** O que vem depois de `/api/:roomId`, com a query, sem decodificar. */
export function capturedUrl(originalUrl: string): string {
  const rest = CAPTURE_PATH.exec(originalUrl)?.[2] ?? '';
  return rest.startsWith('/') ? rest : `/${rest}`;
}
