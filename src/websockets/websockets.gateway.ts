import {
  WebSocketGateway,
  WebSocketServer,
  OnGatewayConnection,
  OnGatewayDisconnect,
} from '@nestjs/websockets';
import { Logger } from '@nestjs/common';
import { JwtService } from '@nestjs/jwt';
import { Server } from 'socket.io';
import type { Socket } from 'socket.io';
import configuration from '../config/configuration';
import type { Order, Shipment } from '../data/store/store.interface';

interface SocketHandshakeAuth {
  token?: string;
}

interface JwtPayload {
  sub: string;
  username: string;
  role: string;
}

@WebSocketGateway({
  cors: {
    origin: configuration().corsOrigins,
    credentials: true,
  },
  transports: ['websocket', 'polling'],
})
export class WebsocketsGateway
  implements OnGatewayConnection, OnGatewayDisconnect
{
  @WebSocketServer()
  server!: Server;

  private readonly logger = new Logger(WebsocketsGateway.name);

  constructor(private readonly jwtService: JwtService) {}

  handleConnection(client: Socket): void {
    const auth = client.handshake.auth as SocketHandshakeAuth | undefined;
    let token: string | undefined = auth?.token;
    if (!token) {
      this.logger.warn(`Connection rejected: no token from ${client.id}`);
      client.disconnect(true);
      return;
    }
    if (typeof token === 'string' && token.startsWith('Bearer ')) {
      token = token.slice(7);
    }
    try {
      const payload = this.jwtService.verify<JwtPayload>(token);
      (client as Socket & { user: JwtPayload }).user = payload;
    } catch {
      this.logger.warn(`Connection rejected: invalid token from ${client.id}`);
      client.disconnect(true);
    }
  }

  handleDisconnect(client: Socket): void {
    this.logger.debug(`Client disconnected: ${client.id}`);
  }

  emitOrderCreated(order: Order): void {
    this.server?.emit('orderCreated', order);
  }

  emitOrderUpdated(order: Order): void {
    this.server?.emit('orderUpdated', order);
  }

  emitOrderDeleted(id: string): void {
    this.server?.emit('orderDeleted', { id });
  }

  emitShipmentCreated(shipment: Shipment): void {
    this.server?.emit('shipmentCreated', shipment);
  }

  emitShipmentUpdated(shipment: Shipment): void {
    this.server?.emit('shipmentUpdated', shipment);
  }

  emitShipmentDeleted(id: string): void {
    this.server?.emit('shipmentDeleted', { id });
  }
}
