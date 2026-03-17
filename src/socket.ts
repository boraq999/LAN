import { io, Socket } from "socket.io-client";

class SocketService {
  private socket: Socket | null = null;

  connect() {
    this.socket = io(window.location.origin);
    return this.socket;
  }

  getSocket() {
    return this.socket;
  }

  disconnect() {
    if (this.socket) {
      this.socket.disconnect();
      this.socket = null;
    }
  }

  identify(userId: number) {
    if (this.socket) {
      this.socket.emit("identify", userId);
    }
  }

  sendMessage(data: any) {
    if (this.socket) {
      this.socket.emit("send_message", data);
    }
  }

  onNewMessage(callback: (message: any) => void) {
    if (this.socket) {
      this.socket.on("new_message", callback);
    }
  }

  onUserStatusChange(callback: (data: any) => void) {
    if (this.socket) {
      this.socket.on("user_status_change", callback);
    }
  }
}

export const socketService = new SocketService();
