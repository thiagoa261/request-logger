import { Injectable } from '@nestjs/common';
import { Cron, CronExpression } from '@nestjs/schedule';
import type { Transaction } from '../database/database.js';
import type { NewAuditLog } from '../database/schema.js';
import { AuditRepository } from './audit.repository.js';

const AUDIT_RETENTION_DAYS = 30;

@Injectable()
export class AuditService {
  constructor(private readonly repository: AuditRepository) {}

  record(entry: NewAuditLog, transaction: Transaction): Promise<void> {
    return this.repository.create(entry, transaction);
  }

  @Cron(CronExpression.EVERY_DAY_AT_3AM)
  removeOld(): Promise<void> {
    const retention = AUDIT_RETENTION_DAYS * 24 * 60 * 60_000;
    return this.repository.removeBefore(new Date(Date.now() - retention));
  }
}
