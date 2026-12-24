import { Injectable } from '@nestjs/common';
import type { Database } from '../database/database.js';
import { auditLogs, type NewAuditLog } from '../database/schema.js';

@Injectable()
export class AuditRepository {
  async create(entry: NewAuditLog, db: Database): Promise<void> {
    await db.insert(auditLogs).values(entry);
  }
}
