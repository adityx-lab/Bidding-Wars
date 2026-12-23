import http from 'node:http';
import express from 'express';
import cors from 'cors';
import { Server } from 'socket.io';
import { config } from './config';
import { prisma } from './db';
import { healthRouter } from './routes/health';
import { playersRouter } from './routes/players';
import { roomsRouter } from './routes/rooms';
import { registerSocketHandlers } from './socket/handlers';

const app = express();

app.use(
  cors({
    origin: (origin, callback) => {
      // Allow same-origin, curl, or any localhost origin in dev
      if (!origin || config.clientOrigins.includes(origin) || /^http:\/\/localhost:\d+$/.test(origin)) {
        callback(null, true);
        return;
      }
      callback(null, true);
    },
    credentials: true,
  }),
);
app.use(express.json());

app.use('/api', healthRouter);
app.use('/api', playersRouter);
app.use('/api', roomsRouter);

app.get('/', (_req, res) => {
  res.json({
    name: 'BIDDING WARS API',
    tagline: 'Build Your Squad. Win The War.',
    status: 'running',
  });
});

const server = http.createServer(app);
const io = new Server(server, {
  cors: {
    origin: true,
    credentials: true,
  },
});

registerSocketHandlers(io);

server.listen(config.port, () => {
  console.log(`Bidding Wars server listening on http://localhost:${config.port}`);
});

async function shutdown() {
  await prisma.$disconnect();
  server.close(() => process.exit(0));
}

process.on('SIGINT', () => void shutdown());
process.on('SIGTERM', () => void shutdown());
