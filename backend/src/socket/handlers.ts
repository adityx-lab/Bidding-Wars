import type { Server, Socket } from 'socket.io';
import type { BotPersonality, SocketAck } from '../../../shared/types';
import { auctionManager } from '../engine/AuctionManager';

interface SocketSession {
  roomCode: string;
  sessionToken: string;
  franchiseId: string;
}

const socketSessions = new Map<string, SocketSession>();

function reply<T>(ack: ((res: SocketAck<T>) => void) | undefined, res: SocketAck<T>) {
  if (typeof ack === 'function') {
    ack(res);
  }
}

export function registerSocketHandlers(io: Server) {
  auctionManager.setBroadcasters(
    (roomCode, state) => {
      io.to(roomCode).emit('room:state', state);
    },
    (roomCode, msg) => {
      io.to(roomCode).emit('chat:new', msg);
    },
  );

  io.on('connection', (socket: Socket) => {
    socket.on(
      'room:subscribe',
      async (
        payload: { roomCode: string; sessionToken: string },
        ack?: (res: SocketAck) => void,
      ) => {
        try {
          const code = (payload?.roomCode ?? '').trim().toUpperCase();
          const room = await auctionManager.getOrLoadRoom(code);
          if (!room) {
            reply(ack, { ok: false, error: 'Room not found.' });
            return;
          }

          await socket.join(code);

          const franchise = payload.sessionToken ? room.getFranchiseByToken(payload.sessionToken) : undefined;
          if (franchise) {
            socketSessions.set(socket.id, {
              roomCode: code,
              sessionToken: payload.sessionToken,
              franchiseId: franchise.id,
            });
            await room.setConnected(franchise.id, true);
          }

          reply(ack, { ok: true, data: room.getState() });
        } catch (err) {
          reply(ack, { ok: false, error: (err as Error).message });
        }
      },
    );

    socket.on('lobby:ready', async (payload: { ready: boolean }, ack?: (res: SocketAck) => void) => {
      try {
        const session = socketSessions.get(socket.id);
        if (!session) return reply(ack, { ok: false, error: 'Not joined to a room.' });
        const room = await auctionManager.getOrLoadRoom(session.roomCode);
        if (!room) return reply(ack, { ok: false, error: 'Room not found.' });
        await room.setReady(session.franchiseId, Boolean(payload?.ready));
        reply(ack, { ok: true });
      } catch (err) {
        reply(ack, { ok: false, error: (err as Error).message });
      }
    });

    socket.on(
      'lobby:add_bot',
      async (
        payload: { personality?: BotPersonality; franchiseCode?: string },
        ack?: (res: SocketAck) => void,
      ) => {
        try {
          const session = socketSessions.get(socket.id);
          if (!session) return reply(ack, { ok: false, error: 'Not joined to a room.' });
          const room = await auctionManager.getOrLoadRoom(session.roomCode);
          if (!room) return reply(ack, { ok: false, error: 'Room not found.' });
          if (!room.isHostToken(session.sessionToken)) {
            return reply(ack, { ok: false, error: 'Only the host can add AI franchises.' });
          }
          await room.addBot(payload?.personality ?? 'BALANCED', payload?.franchiseCode);
          reply(ack, { ok: true });
        } catch (err) {
          reply(ack, { ok: false, error: (err as Error).message });
        }
      },
    );

    socket.on(
      'lobby:remove_franchise',
      async (payload: { franchiseId: string }, ack?: (res: SocketAck) => void) => {
        try {
          const session = socketSessions.get(socket.id);
          if (!session) return reply(ack, { ok: false, error: 'Not joined to a room.' });
          const room = await auctionManager.getOrLoadRoom(session.roomCode);
          if (!room) return reply(ack, { ok: false, error: 'Room not found.' });
          if (!room.isHostToken(session.sessionToken)) {
            return reply(ack, { ok: false, error: 'Only the host can remove franchises.' });
          }
          await room.removeFranchise(payload.franchiseId);
          reply(ack, { ok: true });
        } catch (err) {
          reply(ack, { ok: false, error: (err as Error).message });
        }
      },
    );

    socket.on('auction:start', async (ack?: (res: SocketAck) => void) => {
      try {
        const session = socketSessions.get(socket.id);
        if (!session) return reply(ack, { ok: false, error: 'Not joined to a room.' });
        const room = await auctionManager.getOrLoadRoom(session.roomCode);
        if (!room) return reply(ack, { ok: false, error: 'Room not found.' });
        if (!room.isHostToken(session.sessionToken)) {
          return reply(ack, { ok: false, error: 'Only the host can start the auction.' });
        }
        await room.startAuction();
        reply(ack, { ok: true });
      } catch (err) {
        reply(ack, { ok: false, error: (err as Error).message });
      }
    });

    socket.on('auction:pause', async (ack?: (res: SocketAck) => void) => {
      try {
        const session = socketSessions.get(socket.id);
        if (!session) return reply(ack, { ok: false, error: 'Not joined.' });
        const room = await auctionManager.getOrLoadRoom(session.roomCode);
        if (!room || !room.isHostToken(session.sessionToken)) {
          return reply(ack, { ok: false, error: 'Host only.' });
        }
        await room.pauseAuction();
        reply(ack, { ok: true });
      } catch (err) {
        reply(ack, { ok: false, error: (err as Error).message });
      }
    });

    socket.on('auction:resume', async (ack?: (res: SocketAck) => void) => {
      try {
        const session = socketSessions.get(socket.id);
        if (!session) return reply(ack, { ok: false, error: 'Not joined.' });
        const room = await auctionManager.getOrLoadRoom(session.roomCode);
        if (!room || !room.isHostToken(session.sessionToken)) {
          return reply(ack, { ok: false, error: 'Host only.' });
        }
        await room.resumeAuction();
        reply(ack, { ok: true });
      } catch (err) {
        reply(ack, { ok: false, error: (err as Error).message });
      }
    });

    socket.on('auction:force_hammer', async (ack?: (res: SocketAck) => void) => {
      try {
        const session = socketSessions.get(socket.id);
        if (!session) return reply(ack, { ok: false, error: 'Not joined.' });
        const room = await auctionManager.getOrLoadRoom(session.roomCode);
        if (!room || !room.isHostToken(session.sessionToken)) {
          return reply(ack, { ok: false, error: 'Host only.' });
        }
        await room.forceHammerCurrentLot();
        reply(ack, { ok: true });
      } catch (err) {
        reply(ack, { ok: false, error: (err as Error).message });
      }
    });

    socket.on('auction:start_accelerated', async (ack?: (res: SocketAck) => void) => {
      try {
        const session = socketSessions.get(socket.id);
        if (!session) return reply(ack, { ok: false, error: 'Not joined.' });
        const room = await auctionManager.getOrLoadRoom(session.roomCode);
        if (!room || !room.isHostToken(session.sessionToken)) {
          return reply(ack, { ok: false, error: 'Host only.' });
        }
        await room.startAcceleratedRound();
        reply(ack, { ok: true });
      } catch (err) {
        reply(ack, { ok: false, error: (err as Error).message });
      }
    });

    socket.on('auction:complete', async (ack?: (res: SocketAck) => void) => {
      try {
        const session = socketSessions.get(socket.id);
        if (!session) return reply(ack, { ok: false, error: 'Not joined.' });
        const room = await auctionManager.getOrLoadRoom(session.roomCode);
        if (!room || !room.isHostToken(session.sessionToken)) {
          return reply(ack, { ok: false, error: 'Host only.' });
        }
        await room.completeAuction();
        reply(ack, { ok: true });
      } catch (err) {
        reply(ack, { ok: false, error: (err as Error).message });
      }
    });

    socket.on(
      'bid:place',
      async (
        payload: { amountLakhs?: number; jump?: boolean },
        ack?: (res: SocketAck) => void,
      ) => {
        try {
          const session = socketSessions.get(socket.id);
          if (!session) return reply(ack, { ok: false, error: 'Not joined to a room.' });
          const room = await auctionManager.getOrLoadRoom(session.roomCode);
          if (!room) return reply(ack, { ok: false, error: 'Room not found.' });
          await room.placeBid(
            session.franchiseId,
            payload?.amountLakhs,
            payload?.jump ? 'JUMP' : 'NORMAL',
          );
          reply(ack, { ok: true });
        } catch (err) {
          reply(ack, { ok: false, error: (err as Error).message });
        }
      },
    );

    socket.on('bid:pass', async (ack?: (res: SocketAck) => void) => {
      try {
        const session = socketSessions.get(socket.id);
        if (!session) return reply(ack, { ok: false, error: 'Not joined.' });
        const room = await auctionManager.getOrLoadRoom(session.roomCode);
        if (!room) return reply(ack, { ok: false, error: 'Room not found.' });
        await room.passLot(session.franchiseId);
        reply(ack, { ok: true });
      } catch (err) {
        reply(ack, { ok: false, error: (err as Error).message });
      }
    });

    socket.on(
      'rtm:action',
      async (
        payload: {
          action: 'INVOKE' | 'PASS' | 'COUNTER' | 'MATCH' | 'FOLD';
          counterAmountLakhs?: number;
        },
        ack?: (res: SocketAck) => void,
      ) => {
        try {
          const session = socketSessions.get(socket.id);
          if (!session) return reply(ack, { ok: false, error: 'Not joined.' });
          const room = await auctionManager.getOrLoadRoom(session.roomCode);
          if (!room) return reply(ack, { ok: false, error: 'Room not found.' });
          await room.handleRtmAction(
            session.franchiseId,
            payload.action,
            payload.counterAmountLakhs,
          );
          reply(ack, { ok: true });
        } catch (err) {
          reply(ack, { ok: false, error: (err as Error).message });
        }
      },
    );

    socket.on(
      'chat:send',
      async (payload: { message: string }, ack?: (res: SocketAck) => void) => {
        try {
          const session = socketSessions.get(socket.id);
          if (!session) return reply(ack, { ok: false, error: 'Not joined.' });
          const room = await auctionManager.getOrLoadRoom(session.roomCode);
          if (!room) return reply(ack, { ok: false, error: 'Room not found.' });
          const franchise = room.getFranchiseByToken(session.sessionToken);
          if (!franchise) return reply(ack, { ok: false, error: 'Franchise not found.' });
          await room.addUserChat(franchise, String(payload?.message ?? ''));
          reply(ack, { ok: true });
        } catch (err) {
          reply(ack, { ok: false, error: (err as Error).message });
        }
      },
    );

    socket.on('disconnect', async () => {
      const session = socketSessions.get(socket.id);
      if (!session) return;
      socketSessions.delete(socket.id);
      const room = await auctionManager.getOrLoadRoom(session.roomCode);
      if (!room) return;
      // Only mark disconnected if no other socket holds same sessionToken
      const stillActive = Array.from(socketSessions.values()).some(
        (s) => s.roomCode === session.roomCode && s.sessionToken === session.sessionToken,
      );
      if (!stillActive) {
        await room.setConnected(session.franchiseId, false);
      }
    });
  });
}
