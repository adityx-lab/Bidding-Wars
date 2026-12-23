
import type { Server } from "socket.io";
import { verifyAccessToken } from "../utils/jwt";

export const registerSocketMiddleware = (io: Server): void => {
  io.use((socket, next) => {
    try {
      const token =
        socket.handshake.auth?.token ||
        socket.handshake.headers.authorization?.replace(
          /^Bearer\s+/i,
          ""
        );

      if (!token || typeof token !== "string") {
        return next(new Error("Authentication required"));
      }

      const userId = verifyAccessToken(token);

      socket.data.userId = userId;

      next();
    } catch {
      next(new Error("Invalid or expired authentication token"));
    }
  });
};
