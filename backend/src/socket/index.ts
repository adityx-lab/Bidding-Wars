
import type { Server } from "socket.io";

import { registerSocketMiddleware } from "./socket.middleware";
import { registerSocketHandlers } from "./socket.handlers";

export const initializeSocket = (io: Server): void => {
  registerSocketMiddleware(io);
  registerSocketHandlers(io);

  console.log("Socket.IO authentication initialized");
  console.log("Socket.IO room handlers initialized");
};
