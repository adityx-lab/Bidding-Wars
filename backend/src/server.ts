
import "dotenv/config";

import express from "express";
import cors from "cors";
import { createServer } from "http";
import { Server } from "socket.io";

import healthRoutes from "./routes/health.routes";
import authRoutes from "./routes/auth.routes";
import roomRoutes from "./routes/room.routes";

import { errorHandler } from "./middleware/error.middleware";
import { prisma } from "./config/prisma";
import { initializeSocket } from "./socket";

const app = express();
const httpServer = createServer(app);

const PORT = Number(process.env.PORT) || 5000;

const FRONTEND_URL =
  process.env.FRONTEND_URL || "http://localhost:5173";

app.use(
  cors({
    origin: FRONTEND_URL,
    credentials: true,
  })
);

app.use(express.json());
app.use(express.urlencoded({ extended: true }));

app.use("/api/health", healthRoutes);
app.use("/api/auth", authRoutes);
app.use("/api/rooms", roomRoutes);

app.use(errorHandler);

const io = new Server(httpServer, {
  cors: {
    origin: FRONTEND_URL,
    methods: ["GET", "POST"],
    credentials: true,
  },
});

initializeSocket(io);

async function startServer() {
  try {
    await prisma.$connect();

    httpServer.listen(PORT, () => {
      console.log("----------------------------------");
      console.log("BIDDING WARS BACKEND");
      console.log("----------------------------------");
      console.log(`HTTP Server: http://localhost:${PORT}`);
      console.log(`Health API: http://localhost:${PORT}/api/health`);
      console.log(`Auth API: http://localhost:${PORT}/api/auth`);
      console.log(`Room API: http://localhost:${PORT}/api/rooms`);
      console.log("Database: Connected");
      console.log("Socket.IO: Authenticated and initialized");
      console.log("----------------------------------");
    });
  } catch (error) {
    console.error("Failed to start server:", error);
    await prisma.$disconnect();
    process.exit(1);
  }
}

async function shutdown() {
  console.log("Shutting down server...");

  io.close();

  httpServer.close(async () => {
    await prisma.$disconnect();
    console.log("Server stopped successfully.");
    process.exit(0);
  });
}

process.on("SIGINT", shutdown);
process.on("SIGTERM", shutdown);

startServer();
