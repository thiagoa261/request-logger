import { drizzle } from 'drizzle-orm/node-postgres';
import { migrate } from 'drizzle-orm/node-postgres/migrator';
import type { TestProject } from 'vitest/node';

export default async function setup(project: TestProject) {
  const { env } = project.config;
  const db = drizzle({
    connection: {
      host: env.DB_HOST,
      port: Number(env.DB_PORT),
      user: env.DB_USER,
      password: env.DB_PASSWORD,
      database: env.DB_NAME,
    },
  });
  await migrate(db, { migrationsFolder: './drizzle' });
  await db.$client.end();
}
