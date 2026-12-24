import { Injectable } from '@nestjs/common';
import { InjectDrizzle } from '@nestjs/drizzle';
import { lt } from 'drizzle-orm';
import type { NodePgDatabase } from 'drizzle-orm/node-postgres';
import type { Transaction } from '../database/database.js';
import { auditLogs, type NewAuditLog } from '../database/schema.js';

@Injectable()
export class AuditRepository {
  constructor(@InjectDrizzle() private readonly db: NodePgDatabase) {}

  async create(entry: NewAuditLog, transaction: Transaction): Promise<void> {
    await transaction.insert(auditLogs).values(entry);
  }

  async removeBefore(date: Date): Promise<void> {
    await this.db.delete(auditLogs).where(lt(auditLogs.createdAt, date));
  }
}
