import React from "react";
import { io } from "socket.io-client";

import { API_BASE_URL } from "./api";

const FALLBACK_SOCKET_URL = API_BASE_URL.replace(/\/api\/?$/, "");
const SOCKET_URL = process.env.EXPO_PUBLIC_SOCKET_URL || FALLBACK_SOCKET_URL;

let socket;

export function connectSocket() {
  if (socket?.connected) {
    return socket;
  }

  if (!socket) {
    socket = io(SOCKET_URL, {
      transports: ["websocket"],
      autoConnect: true,
      reconnection: true,
    });
  } else if (!socket.connected) {
    socket.connect();
  }

  return socket;
}

export function getSocket() {
  return socket;
}

export function disconnectSocket() {
  if (socket) {
    socket.disconnect();
  }
}

export default function SocketRoutePlaceholder() {
  return null;
}
