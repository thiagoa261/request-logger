import { Module } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { JwtModule } from '@nestjs/jwt';
import type { Env } from '../config/env.js';
import { RoomAccessGuard } from './room-access.guard.js';
import { RoomTokensService } from './room-tokens.service.js';
import { RoomsCleanupService } from './rooms-cleanup.service.js';
import { RoomsController } from './rooms.controller.js';
import { RoomsRepository } from './rooms.repository.js';
import { RoomsService } from './rooms.service.js';

@Module({
  imports: [
    JwtModule.registerAsync({
      inject: [ConfigService],
      useFactory: (config: ConfigService<Env, true>) => ({
        secret: config.get('JWT_SECRET', { infer: true }),
      }),
    }),
  ],
  controllers: [RoomsController],
  providers: [
    RoomsService,
    RoomsRepository,
    RoomsCleanupService,
    RoomTokensService,
    RoomAccessGuard,
  ],
  exports: [RoomsService, RoomAccessGuard],
})
export class RoomsModule {}
