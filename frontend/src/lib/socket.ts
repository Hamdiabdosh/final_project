import { io, Socket } from "socket.io-client";

let socket: Socket | null = null;

export const initSocket = (userId?: number, role?: string) => {
  if (socket?.connected) {
    return socket;
  }

  socket = io("http://localhost:5000", {
    autoConnect: true,
    reconnection: true,
    reconnectionDelay: 1000,
    reconnectionAttempts: 5,
  });

  socket.on("connect", () => {
    console.log("🔌 Socket connected:", socket?.id);
    
    if (role) {
      socket?.emit("join_role", role);
    }
    if (userId) {
      socket?.emit("join_user", userId);
    }
  });

  socket.on("disconnect", () => {
    console.log("🔌 Socket disconnected");
  });

  socket.on("connect_error", (error) => {
    console.error("🔌 Socket connection error:", error);
  });

  return socket;
};

export const getSocket = () => {
  if (!socket) {
    console.warn("⚠️ Socket not initialized. Call initSocket() first.");
  }
  return socket;
};

export const disconnectSocket = () => {
  if (socket) {
    socket.disconnect();
    socket = null;
  }
};

// Event listeners for different notifications
export const onNewNotification = (callback: (data: any) => void) => {
  socket?.on("notification:new", callback);
};

export const onRequestStatusChange = (callback: (data: any) => void) => {
  socket?.on("request:status_changed", callback);
};

export const onNewMessage = (callback: (data: any) => void) => {
  socket?.on("chat:message", callback);
};

export const onUserOnline = (callback: (data: any) => void) => {
  socket?.on("user:online", callback);
};

// Remove event listeners
export const removeAllListeners = () => {
  socket?.removeAllListeners();
};