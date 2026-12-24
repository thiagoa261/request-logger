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

export type CreateRoomInput = z.infer<typeof createRoomSchema>;
export type AccessRoomInput = z.infer<typeof accessRoomSchema>;
