import {
  type CanActivate,
  type ExecutionContext,
  Injectable,
} from '@nestjs/common';
import type { Request } from 'express';
import { RoomsService } from './rooms.service.js';

@Injectable()
export class RoomAccessGuard implements CanActivate {
  constructor(private readonly rooms: RoomsService) {}

  async canActivate(context: ExecutionContext): Promise<boolean> {
    const request = context
      .switchToHttp()
      .getRequest<Request<{ roomId: string }>>();
    const token = request.headers.authorization?.match(/^Bearer (.+)$/i)?.[1];
    await this.rooms.assertAccess(request.params.roomId, token);
    return true;
  }
}
