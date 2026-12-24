import { z } from 'zod';

export const envSchema = z.object({
  PORT: z.coerce.number().int().min(0).max(65535).default(3333),
  DATABASE_URL: z.url(),
  JWT_SECRET: z.string().min(32),
  TRUST_PROXY: z.string().default('loopback'),
  MAX_BODY_BYTES: z.coerce
    .number()
    .int()
    .positive()
    .default(50 * 1024 * 1024),
});

export type Env = z.infer<typeof envSchema>;

export const validateEnv = (config: Record<string, unknown>): Env =>
  envSchema.parse(config);
