import { Injectable, ServiceUnavailableException } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import type { Env } from '../config/env.js';

const FULL_BODIES_PER_IP = 3;
const FULL_BODIES_TOTAL = 10;

export interface MemoryReservation {
  add(bytes: number): boolean;
  release(): void;
}

/** Limita quanto as capturas em andamento ocupam de memória, por IP e no total. */
@Injectable()
export class ReceivingMemory {
  private total = 0;
  private readonly byIp = new Map<string, number>();

  constructor(private readonly config: ConfigService<Env, true>) {}

  reserve(ip: string): MemoryReservation {
    let reserved = 0;
    return {
      add: (bytes) => {
        const maxBody = this.config.get('MAX_BODY_BYTES', { infer: true });
        const used = this.byIp.get(ip) ?? 0;
        if (
          used + bytes > maxBody * FULL_BODIES_PER_IP ||
          this.total + bytes > maxBody * FULL_BODIES_TOTAL
        ) {
          return false;
        }
        reserved += bytes;
        this.total += bytes;
        this.byIp.set(ip, used + bytes);
        return true;
      },
      release: () => {
        const remaining = (this.byIp.get(ip) ?? 0) - reserved;
        if (remaining > 0) this.byIp.set(ip, remaining);
        else this.byIp.delete(ip);
        this.total -= reserved;
        reserved = 0;
      },
    };
  }
}

export const receivingMemoryFull = () =>
  new ServiceUnavailableException(
    'Muitos bodies grandes chegando ao mesmo tempo. Tente de novo em instantes.',
  );
