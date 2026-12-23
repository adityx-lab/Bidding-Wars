import { Router } from 'express';
import { z } from 'zod';
import { auctionManager } from '../engine/AuctionManager';
import type { AuthResponseDTO } from '../../../shared/types';

export const roomsRouter = Router();

const createRoomSchema = z.object({
  name: z.string().min(1).max(48),
  hostName: z.string().min(1).max(24),
  franchiseCode: z.string().min(2).max(5),
  settings: z
    .object({
      purseLakhs: z.number().int().min(4000).max(20000).optional(),
      minSquad: z.number().int().min(3).max(18).optional(),
      maxSquad: z.number().int().min(6).max(25).optional(),
      maxOverseas: z.number().int().min(4).max(8).optional(),
      bidTimerSeconds: z.number().int().min(8).max(30).optional(),
      rtmEnabled: z.boolean().optional(),
      rtmCardsPerTeam: z.number().int().min(1).max(3).optional(),
      poolMode: z.enum(['QUICK', 'FULL']).optional(),
      maxFranchises: z.number().int().min(2).max(10).optional(),
      isPublic: z.boolean().optional(),
    })
    .optional()
    .default({}),
  autoFillBots: z.boolean().optional(),
  botCount: z.number().int().min(1).max(9).optional(),
});

const joinRoomSchema = z.object({
  roomCode: z.string().min(4).max(10),
  ownerName: z.string().min(1).max(24),
  franchiseCode: z.string().min(2).max(5).optional(),
  sessionToken: z.string().optional(),
});

roomsRouter.get('/rooms', async (_req, res) => {
  try {
    const rooms = await auctionManager.listPublicRooms();
    res.json({ ok: true, rooms });
  } catch (err) {
    res.status(500).json({ ok: false, error: (err as Error).message });
  }
});

roomsRouter.post('/rooms', async (req, res) => {
  try {
    const parsed = createRoomSchema.safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({ ok: false, error: parsed.error.issues[0]?.message ?? 'Invalid request' });
      return;
    }

    const result = await auctionManager.createRoom(parsed.data);
    const response: AuthResponseDTO = {
      room: result.room.getState(),
      franchiseId: result.franchiseId,
      franchiseCode: result.franchiseCode,
      sessionToken: result.sessionToken,
      isHost: result.isHost,
    };
    res.status(201).json({ ok: true, data: response });
  } catch (err) {
    res.status(400).json({ ok: false, error: (err as Error).message });
  }
});

roomsRouter.get('/rooms/:code', async (req, res) => {
  try {
    const room = await auctionManager.getOrLoadRoom(req.params.code);
    if (!room) {
      res.status(404).json({ ok: false, error: 'Room not found.' });
      return;
    }
    res.json({ ok: true, data: room.getState() });
  } catch (err) {
    res.status(500).json({ ok: false, error: (err as Error).message });
  }
});

roomsRouter.post('/rooms/:code/join', async (req, res) => {
  try {
    const parsed = joinRoomSchema.safeParse({ ...req.body, roomCode: req.params.code });
    if (!parsed.success) {
      res.status(400).json({ ok: false, error: parsed.error.issues[0]?.message ?? 'Invalid join payload' });
      return;
    }

    const room = await auctionManager.getOrLoadRoom(parsed.data.roomCode);
    if (!room) {
      res.status(404).json({ ok: false, error: 'Room not found. Check the 6-character code.' });
      return;
    }

    // Reconnect existing session if valid token provided
    if (parsed.data.sessionToken) {
      const existing = room.getFranchiseByToken(parsed.data.sessionToken);
      if (existing) {
        await room.setConnected(existing.id, true);
        const response: AuthResponseDTO = {
          room: room.getState(),
          franchiseId: existing.id,
          franchiseCode: existing.code,
          sessionToken: existing.sessionToken,
          isHost: existing.isHost,
        };
        res.json({ ok: true, data: response });
        return;
      }
    }

    if (!parsed.data.franchiseCode) {
      res.status(400).json({ ok: false, error: 'Please select an available franchise.' });
      return;
    }

    const franchise = await room.joinHuman(parsed.data.ownerName, parsed.data.franchiseCode);
    const response: AuthResponseDTO = {
      room: room.getState(),
      franchiseId: franchise.id,
      franchiseCode: franchise.code,
      sessionToken: franchise.sessionToken,
      isHost: false,
    };
    res.json({ ok: true, data: response });
  } catch (err) {
    res.status(400).json({ ok: false, error: (err as Error).message });
  }
});

roomsRouter.get('/rooms/:code/results', async (req, res) => {
  try {
    const room = await auctionManager.getOrLoadRoom(req.params.code);
    if (!room) {
      res.status(404).json({ ok: false, error: 'Room not found.' });
      return;
    }
    res.json({ ok: true, data: room.getResults() });
  } catch (err) {
    res.status(500).json({ ok: false, error: (err as Error).message });
  }
});
