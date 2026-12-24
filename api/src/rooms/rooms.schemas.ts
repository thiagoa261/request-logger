import { z } from 'zod';

const password = z
  .string()
  .min(4, 'A senha precisa ter pelo menos 4 caracteres')
  .max(72, 'A senha pode ter no máximo 72 caracteres');

export const createRoomSchema = z.object({
  durationMinutes: z
    .int('A duração precisa ser um número inteiro de minutos')
    .min(5, 'A duração mínima é de 5 minutos')
    .max(300, 'A duração máxima é de 5 horas'),
  password: password.optional(),
});

export const accessRoomSchema = z.object({ password: z.string().max(72) });

const MAX_RESPONSE_BODY_BYTES = 256 * 1024;

// Controlados pelo servidor: quebrariam a conexão ou a proteção da origem do app.
const FORBIDDEN_HEADERS = new Set([
  'alt-svc',
  'clear-site-data',
  'connection',
  'content-length',
  'content-security-policy',
  'keep-alive',
  'nel',
  'report-to',
  'reporting-endpoints',
  'service-worker-allowed',
  'set-cookie',
  'strict-transport-security',
  'trailer',
  'transfer-encoding',
  'upgrade',
  'x-sendfile',
]);
const FORBIDDEN_PREFIX = 'x-accel-';

const isForbidden = (name: string) =>
  FORBIDDEN_HEADERS.has(name) || name.startsWith(FORBIDDEN_PREFIX);

const headerName = z
  .string()
  .max(256, 'Nome de header grande demais')
  .regex(/^[\w!#$%&'*+.^`|~-]+$/, 'Nome de header inválido')
  .refine((name) => !isForbidden(name.toLowerCase()), {
    error: ({ input }) => `O header ${String(input)} não pode ser configurado`,
  });

const headerValue = z
  .string()
  .max(4096, 'Valor de header grande demais')
  .regex(/^[\t\x20-\x7e\x80-\xff]*$/, 'Valor de header inválido');

export const roomResponseSchema = z.object({
  status: z
    .int('O status precisa ser um número inteiro')
    .min(200, 'O status precisa estar entre 200 e 599')
    .max(599, 'O status precisa estar entre 200 e 599'),
  headers: z
    .array(z.tuple([headerName, headerValue]))
    .max(50, 'São permitidos no máximo 50 headers'),
  body: z
    .string()
    .refine((body) => !body.includes('\0'), 'O body não pode ter byte nulo')
    .refine(
      (body) => Buffer.byteLength(body) <= MAX_RESPONSE_BODY_BYTES,
      'O body pode ter no máximo 256 KB',
    ),
});

export type RoomResponse = z.infer<typeof roomResponseSchema>;
export type CreateRoomInput = z.infer<typeof createRoomSchema>;
export type AccessRoomInput = z.infer<typeof accessRoomSchema>;
