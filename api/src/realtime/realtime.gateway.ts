import { OnEvent } from '@nestjs/event-emitter';
import {
  type OnGatewayInit,
  WebSocketGateway,
  WebSocketServer,
} from '@nestjs/websockets';
import type { Server, Socket } from 'socket.io';
import {
  REQUEST_CAPTURED,
  type RequestCapturedEvent,
} from '../requests/requests.events.js';
import { ROOM_CLOSED, type RoomClosedEvent } from '../rooms/rooms.events.js';
import { RoomsService } from '../rooms/rooms.service.js';

const text = (value: unknown) =>
  typeof value === 'string' ? value : undefined;

@WebSocketGateway({
  path: '/api/socket.io',
  // O acesso depende do token no handshake, não da origem nem de cookies.
  cors: { origin: true },
})
export class RealtimeGateway implements OnGatewayInit<Server> {
  @WebSocketServer()
  private readonly server!: Server;

  constructor(private readonly rooms: RoomsService) {}

  afterInit(server: Server) {
    server.use((socket, next) => {
      this.join(socket).then(
        () => next(),
        () => next(new Error('Acesso negado')),
      );
    });
  }

  @OnEvent(REQUEST_CAPTURED)
  onRequestCaptured({ roomId, summary }: RequestCapturedEvent) {
    this.server.to(roomId).emit('request:captured', summary);
  }

  @OnEvent(ROOM_CLOSED)
  onRoomClosed({ roomId }: RoomClosedEvent) {
    this.server.to(roomId).emit('room:closed');
    this.server.in(roomId).disconnectSockets();
  }

  private async join(socket: Socket): Promise<void> {
    const { roomId, accessToken } = socket.handshake.auth;
    const room = await this.rooms.assertAccess(
      text(roomId) ?? '',
      text(accessToken),
    );
    await socket.join(room.id);
  }
}
