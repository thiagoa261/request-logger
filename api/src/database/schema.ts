import {
  bigint,
  boolean,
  bytea,
  index,
  integer,
  jsonb,
  pgTable,
  text,
  timestamp,
} from 'drizzle-orm/pg-core';

export type HeaderPair = [name: string, value: string];

const instant = (name: string) =>
  timestamp(name, { withTimezone: true, precision: 3, mode: 'date' });

export const rooms = pgTable(
  'rooms',
  {
    id: text().primaryKey(),
    passwordHash: text('password_hash'),
    responseStatus: integer('response_status').notNull(),
    responseHeaders: jsonb('response_headers').$type<HeaderPair[]>().notNull(),
    responseBody: text('response_body').notNull(),
    createdAt: instant('created_at').notNull(),
    expiresAt: instant('expires_at').notNull(),
  },
  (table) => [index('rooms_expires_at_idx').on(table.expiresAt)],
);

export const capturedRequests = pgTable(
  'captured_requests',
  {
    id: bigint({ mode: 'number' }).primaryKey().generatedAlwaysAsIdentity(),
    roomId: text('room_id')
      .notNull()
      .references(() => rooms.id, { onDelete: 'cascade' }),
    method: text().notNull(),
    url: text().notNull(),
    ip: text().notNull(),
    headers: jsonb().$type<HeaderPair[]>().notNull(),
    body: bytea().notNull(),
    bodySize: bigint('body_size', { mode: 'number' }).notNull(),
    bodyTruncated: boolean('body_truncated').notNull(),
    responseStatus: integer('response_status').notNull(),
    responseHeaders: jsonb('response_headers').$type<HeaderPair[]>().notNull(),
    responseBody: text('response_body').notNull(),
    receivedAt: instant('received_at').notNull(),
  },
  (table) => [
    index('captured_requests_room_id_id_idx').on(table.roomId, table.id),
  ],
);

// Sem chave estrangeira: o registro permanece depois que a sala é excluída.
export const auditLogs = pgTable(
  'audit_logs',
  {
    id: bigint({ mode: 'number' }).primaryKey().generatedAlwaysAsIdentity(),
    roomId: text('room_id').notNull(),
    method: text().notNull(),
    path: text().notNull(),
    ip: text().notNull(),
    createdAt: instant('created_at').notNull(),
  },
  (table) => [index('audit_logs_created_at_idx').on(table.createdAt)],
);

export type Room = typeof rooms.$inferSelect;
export type NewRoom = typeof rooms.$inferInsert;
export type CapturedRequest = typeof capturedRequests.$inferSelect;
export type NewCapturedRequest = typeof capturedRequests.$inferInsert;
export type NewAuditLog = typeof auditLogs.$inferInsert;
