import {
  WebSocketGateway,
  WebSocketServer,
  SubscribeMessage,
  OnGatewayConnection,
  OnGatewayDisconnect,
  ConnectedSocket,
  MessageBody,
} from "@nestjs/websockets";
import { Server, Socket } from "socket.io";
import { JwtService } from "@nestjs/jwt";
import { UnauthorizedException } from "@nestjs/common";

@WebSocketGateway({
  cors: {
    origin: [
      "http://localhost:5173",
      "http://localhost:5174",
      process.env.CORS_ORIGIN,
    ].filter(Boolean),
    credentials: true,
  },
})
export class EventsGateway implements OnGatewayConnection, OnGatewayDisconnect {
  @WebSocketServer()
  server: Server;

  private connectedUsers = new Map<string, string>(); // userId -> socketId

  constructor(private jwtService: JwtService) {}

  async handleConnection(client: Socket) {
    try {
      const token =
        client.handshake.auth.token ||
        client.handshake.headers.authorization?.split(" ")[1];

      if (!token) {
        console.error("[WebSocket] No token provided for client:", client.id);
        throw new UnauthorizedException("No token provided");
      }

      const payload = await this.jwtService.verifyAsync(token, {
        secret: process.env.JWT_SECRET,
      });

      client.data.user = payload;
      this.connectedUsers.set(payload.sub, client.id);

      console.log(
        `[WebSocket] ✅ Client connected: ${client.id}, User: ${payload.email}`
      );

      // Notify others that user is online
      this.server.emit("user:online", {
        userId: payload.sub,
        userName: payload.email,
      });
    } catch (error) {
      console.error("[WebSocket] ❌ Auth error:", error.message);
      client.disconnect();
    }
  }

  handleDisconnect(client: Socket) {
    if (client.data.user) {
      const userId = client.data.user.sub;
      this.connectedUsers.delete(userId);

      console.log(`Client disconnected: ${client.id}`);

      // Notify others that user is offline
      this.server.emit("user:offline", {
        userId,
      });
    }
  }

  // Emit notification to specific user
  emitToUser(userId: string, event: string, data: any) {
    const socketId = this.connectedUsers.get(userId);
    if (socketId) {
      this.server.to(socketId).emit(event, data);
    }
  }

  // Emit to all connected users
  emitToAll(event: string, data: any) {
    this.server.emit(event, data);
  }

  @SubscribeMessage("task:update")
  handleTaskUpdate(
    @ConnectedSocket() client: Socket,
    @MessageBody() data: any
  ) {
    // Broadcast task update to all clients
    this.server.emit("task:updated", data);
  }

  @SubscribeMessage("comment:add")
  handleCommentAdd(
    @ConnectedSocket() client: Socket,
    @MessageBody() data: any
  ) {
    // Broadcast new comment to all clients
    this.server.emit("comment:added", data);
  }
}
