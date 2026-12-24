import { Injectable } from '@nestjs/common';
import { JwtService } from '@nestjs/jwt';
import type { Room } from '../database/schema.js';

interface RoomTokenPayload {
  sub: string;
  exp: number;
}

@Injectable()
export class RoomTokensService {
  constructor(private readonly jwt: JwtService) {}

  issue(room: Room): Promise<string> {
    const payload: RoomTokenPayload = {
      sub: room.id,
      exp: Math.ceil(room.expiresAt.getTime() / 1000),
    };
    return this.jwt.signAsync(payload);
  }

  async isValid(roomId: string, token: string): Promise<boolean> {
    try {
      const { sub } = await this.jwt.verifyAsync<RoomTokenPayload>(token);
      return sub === roomId;
    } catch {
      return false;
    }
  }
}
