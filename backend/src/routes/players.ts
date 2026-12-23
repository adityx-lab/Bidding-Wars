import { Router } from 'express';
import { prisma } from '../db';

export const playersRouter = Router();

playersRouter.get('/players', async (req, res) => {
  try {
    const role = typeof req.query.role === 'string' ? req.query.role.toUpperCase() : undefined;
    const set = typeof req.query.set === 'string' ? req.query.set.toUpperCase() : undefined;
    const search = typeof req.query.q === 'string' ? req.query.q.trim() : undefined;

    const where: Record<string, unknown> = {};
    if (role && ['BAT', 'BOWL', 'AR', 'WK'].includes(role)) where.role = role;
    if (set) where.auctionSet = set;
    if (search) where.name = { contains: search };

    const players = await prisma.player.findMany({
      where,
      orderBy: [{ overallRating: 'desc' }, { basePriceLakhs: 'desc' }],
    });

    res.json({ ok: true, players });
  } catch (err) {
    res.status(500).json({ ok: false, error: (err as Error).message });
  }
});
