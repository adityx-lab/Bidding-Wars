import { Router } from 'express';
import { prisma } from '../db';

export const healthRouter = Router();

healthRouter.get('/health', async (_req, res) => {
  try {
    const playerCount = await prisma.player.count();
    res.json({
      ok: true,
      service: 'bidding-wars-backend',
      playerCount,
      timestamp: new Date().toISOString(),
    });
  } catch (err) {
    res.status(500).json({ ok: false, error: (err as Error).message });
  }
});
