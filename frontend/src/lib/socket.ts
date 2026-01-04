import { io, Socket } from "socket.io-client";

class SocketService {
  private socket: Socket | null = null;

  connect(token: string) {
    if (this.socket?.connected) {
      console.log("[Socket] Already connected, skipping connection");
      return;
    }

    console.log("[Socket] Initiating connection...");
    this.socket = io(
      (import.meta as any).env.VITE_API_URL || "http://localhost:3000",
      {
        auth: {
          token,
        },
        transports: ["websocket", "polling"],
      }
    );

    this.socket.on("connect", () => {
      console.log("[Socket] ✅ Connected successfully! ID:", this.socket?.id);
    });

    this.socket.on("disconnect", (reason) => {
      console.log("[Socket] ⚠️ Disconnected. Reason:", reason);
    });

    this.socket.on("connect_error", (error) => {
      console.error("[Socket] ❌ Connection error:", error.message);
    });

    // Listen to all events for debugging
    this.socket.onAny((eventName, ...args) => {
      console.log(`[Socket] 📩 Received event: ${eventName}`, args);
    });
  }

  disconnect() {
    if (this.socket) {
      console.log("[Socket] Disconnecting...");
      this.socket.disconnect();
      this.socket = null;
    }
  }

  on(event: string, callback: (...args: any[]) => void) {
    if (this.socket) {
      this.socket.on(event, callback);
      console.log(`[Socket] 👂 Listening to event: ${event}`);
    } else {
      console.warn(
        `[Socket] ⚠️ Cannot listen to ${event} - socket not connected`
      );
    }
  }

  off(event: string, callback?: (...args: any[]) => void) {
    if (this.socket) {
      this.socket.off(event, callback);
      console.log(`[Socket] 🔇 Stopped listening to event: ${event}`);
    }
  }

  emit(event: string, data: any) {
    if (this.socket) {
      this.socket.emit(event, data);
      console.log(`[Socket] 📤 Emitted event: ${event}`, data);
    } else {
      console.warn(`[Socket] ⚠️ Cannot emit ${event} - socket not connected`);
    }
  }

  isConnected() {
    const connected = this.socket?.connected || false;
    console.log(`[Socket] Connection status: ${connected}`);
    return connected;
  }
}

export const socketService = new SocketService();
