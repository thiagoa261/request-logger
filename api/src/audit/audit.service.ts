import { Injectable } from '@nestjs/common';
import type { Transaction } from '../database/database.js';
import type { NewAuditLog } from '../database/schema.js';
import { AuditRepository } from './audit.repository.js';

@Injectable()
export class AuditService {
  constructor(private readonly repository: AuditRepository) {}

  record(entry: NewAuditLog, transaction: Transaction): Promise<void> {
    return this.repository.create(entry, transaction);
  }
}
