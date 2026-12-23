import crypto from 'node:crypto';
import type {
  BotPersonality,
  ChatMessageDTO,
  CreateRoomPayload,
  PlayerDTO,
  PoolMode,
  RoomSettings,
  RoomStateDTO,
  RoomStatus,
  RoomSummaryDTO,
} from '../../../shared/types';
import {
  BOT_OWNER_NAMES,
  DEFAULT_ROOM_SETTINGS,
  FRANCHISE_BY_CODE,
  FRANCHISE_PRESETS,
} from '../../../shared/constants';
import { prisma } from '../db';
import { AuctionRoom, type ChatBroadcaster, type RoomBroadcaster } from './AuctionRoom';

const SET_ORDER = ['M1', 'M2', 'BA1', 'WK1', 'AR1', 'FA1', 'SP1', 'UC1'];
const BOT_ROTATION: BotPersonality[] = ['AGGRESSIVE', 'BALANCED', 'VALUE_HUNTER', 'YOUTH_FOCUSED'];

function generateRoomCode(): string {
  const chars = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
  let code = '';
  for (let i = 0; i < 6; i++) {
    code += chars[Math.floor(Math.random() * chars.length)];
  }
  return code;
}

function toPlayerDTO(p: {
  id: string;
  name: string;
  country: string;
  countryCode: string;
  isOverseas: boolean;
  role: string;
  auctionSet: string;
  battingStyle: string;
  bowlingStyle: string;
  basePriceLakhs: number;
  overallRating: number;
  age: number;
  isCapped: boolean;
  matches: number;
  runs: number;
  strikeRate: number;
  average: number;
  wickets: number;
  economy: number;
  bestBowling: string | null;
  highlight: string | null;
  previousFranchiseCode: string | null;
}): PlayerDTO {
  return {
    ...p,
    role: p.role as PlayerDTO['role'],
    auctionSet: p.auctionSet as PlayerDTO['auctionSet'],
  };
}

function selectPlayersForPool(allPlayers: PlayerDTO[], mode: PoolMode): PlayerDTO[] {
  const grouped = new Map<string, PlayerDTO[]>();
  for (const s of SET_ORDER) grouped.set(s, []);
  for (const p of allPlayers) {
    const arr = grouped.get(p.auctionSet) ?? [];
    arr.push(p);
    grouped.set(p.auctionSet, arr);
  }

  // Shuffle within each set so every auction feels fresh
  const shuffle = <T,>(items: T[]) => {
    const copy = [...items];
    for (let i = copy.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [copy[i], copy[j]] = [copy[j], copy[i]];
    }
    return copy;
  };

  if (mode === 'FULL') {
    return SET_ORDER.flatMap((s) => shuffle(grouped.get(s) ?? []));
  }

  // QUICK mode: exciting curated 28-player mega auction (~6-10 min fast game!)
  const quickCounts: Record<string, number> = {
    M1: 6,
    M2: 4,
    BA1: 4,
    WK1: 3,
    AR1: 4,
    FA1: 3,
    SP1: 2,
    UC1: 2,
  };
  return SET_ORDER.flatMap((s) => shuffle(grouped.get(s) ?? []).slice(0, quickCounts[s] ?? 2));
}

export class AuctionManager {
  private rooms = new Map<string, AuctionRoom>();
  private onBroadcast: RoomBroadcaster = () => {};
  private onChat: ChatBroadcaster = () => {};

  public setBroadcasters(onBroadcast: RoomBroadcaster, onChat: ChatBroadcaster) {
    this.onBroadcast = onBroadcast;
    this.onChat = onChat;
  }

  public async createRoom(payload: CreateRoomPayload) {
    const settings: RoomSettings = {
      purseLakhs: Math.max(4000, Math.min(20000, Number(payload.settings.purseLakhs ?? DEFAULT_ROOM_SETTINGS.purseLakhs))),
      minSquad: Math.max(3, Math.min(18, Number(payload.settings.minSquad ?? DEFAULT_ROOM_SETTINGS.minSquad))),
      maxSquad: Math.max(6, Math.min(25, Number(payload.settings.maxSquad ?? DEFAULT_ROOM_SETTINGS.maxSquad))),
      maxOverseas: Math.max(4, Math.min(8, Number(payload.settings.maxOverseas ?? DEFAULT_ROOM_SETTINGS.maxOverseas))),
      bidTimerSeconds: Math.max(8, Math.min(30, Number(payload.settings.bidTimerSeconds ?? DEFAULT_ROOM_SETTINGS.bidTimerSeconds))),
      rtmEnabled: payload.settings.rtmEnabled ?? DEFAULT_ROOM_SETTINGS.rtmEnabled,
      rtmCardsPerTeam: Math.max(1, Math.min(3, Number(payload.settings.rtmCardsPerTeam ?? DEFAULT_ROOM_SETTINGS.rtmCardsPerTeam))),
      poolMode: (payload.settings.poolMode === 'FULL' ? 'FULL' : 'QUICK'),
      maxFranchises: Math.max(2, Math.min(10, Number(payload.settings.maxFranchises ?? DEFAULT_ROOM_SETTINGS.maxFranchises))),
      isPublic: payload.settings.isPublic ?? true,
    };

    const hostPreset = FRANCHISE_BY_CODE[payload.franchiseCode];
    if (!hostPreset) {
      throw new Error('Invalid host franchise selected.');
    }

    // Generate unique 6-char room code
    let code = generateRoomCode();
    for (let attempt = 0; attempt < 10; attempt++) {
      const existing = await prisma.room.findUnique({ where: { code } });
      if (!existing) break;
      code = generateRoomCode();
    }

    const allPlayersRaw = await prisma.player.findMany();
    if (allPlayersRaw.length === 0) {
      throw new Error('Player database is empty. Run npm run db:setup to seed players.');
    }
    const selectedPlayers = selectPlayersForPool(allPlayersRaw.map(toPlayerDTO), settings.poolMode);

    const hostToken = crypto.randomBytes(24).toString('hex');

    const createdRoom = await prisma.room.create({
      data: {
        code,
        name: payload.name.trim().slice(0, 48) || `${hostPreset.shortName} Mega Auction`,
        status: 'LOBBY',
        currentRound: 1,
        purseLakhs: settings.purseLakhs,
        minSquad: settings.minSquad,
        maxSquad: settings.maxSquad,
        maxOverseas: settings.maxOverseas,
        bidTimerSeconds: settings.bidTimerSeconds,
        rtmEnabled: settings.rtmEnabled,
        rtmCardsPerTeam: settings.rtmCardsPerTeam,
        poolMode: settings.poolMode,
        maxFranchises: settings.maxFranchises,
        isPublic: settings.isPublic,
        hostToken,
      },
    });

    const hostFranchise = await prisma.franchise.create({
      data: {
        roomId: createdRoom.id,
        code: hostPreset.code,
        name: hostPreset.name,
        shortName: hostPreset.shortName,
        primaryColor: hostPreset.primaryColor,
        secondaryColor: hostPreset.secondaryColor,
        ownerName: payload.hostName.trim().slice(0, 24) || 'Host',
        sessionToken: hostToken,
        isBot: false,
        isConnected: true,
        isReady: true,
        isHost: true,
        purseLeftLakhs: settings.purseLakhs,
        rtmCardsLeft: settings.rtmEnabled ? settings.rtmCardsPerTeam : 0,
      },
    });

    // Optional AI auto-fill
    if (payload.autoFillBots) {
      const targetBots = Math.min(
        settings.maxFranchises - 1,
        Math.max(1, Number(payload.botCount ?? settings.maxFranchises - 1)),
      );
      const availablePresets = FRANCHISE_PRESETS.filter((p) => p.code !== hostPreset.code);
      for (let i = 0; i < targetBots && i < availablePresets.length; i++) {
        const bp = availablePresets[i];
        const personality = BOT_ROTATION[i % BOT_ROTATION.length];
        await prisma.franchise.create({
          data: {
            roomId: createdRoom.id,
            code: bp.code,
            name: bp.name,
            shortName: bp.shortName,
            primaryColor: bp.primaryColor,
            secondaryColor: bp.secondaryColor,
            ownerName: BOT_OWNER_NAMES[personality],
            sessionToken: `bot_${crypto.randomBytes(16).toString('hex')}`,
            isBot: true,
            botPersonality: personality,
            isConnected: true,
            isReady: true,
            isHost: false,
            purseLeftLakhs: settings.purseLakhs,
            rtmCardsLeft: settings.rtmEnabled ? settings.rtmCardsPerTeam : 0,
          },
        });
      }
    }

    // Create auction lots
    await prisma.auctionLot.createMany({
      data: selectedPlayers.map((p, idx) => ({
        roomId: createdRoom.id,
        playerId: p.id,
        orderIndex: idx,
        round: 1,
        status: 'UPCOMING',
        currentBidLakhs: 0,
        bidCount: 0,
      })),
    });

    await prisma.chatMessage.create({
      data: {
        roomId: createdRoom.id,
        senderName: 'Auctioneer',
        franchiseCode: null,
        message: `Room ${code} created by ${hostFranchise.ownerName}. Share code ${code} to invite friends!`,
        isSystem: true,
      },
    });

    const room = await this.getOrLoadRoom(code);
    if (!room) throw new Error('Failed to initialize room.');
    return {
      room,
      franchiseId: hostFranchise.id,
      franchiseCode: hostFranchise.code,
      sessionToken: hostToken,
      isHost: true,
    };
  }

  public async getOrLoadRoom(rawCode: string): Promise<AuctionRoom | null> {
    const code = rawCode.trim().toUpperCase();
    const cached = this.rooms.get(code);
    if (cached) return cached;

    const record = await prisma.room.findUnique({
      where: { code },
      include: {
        franchises: { orderBy: { joinedAt: 'asc' } },
        lots: {
          orderBy: { orderIndex: 'asc' },
          include: { player: true },
        },
        chatMessages: {
          orderBy: { createdAt: 'asc' },
          take: 60,
        },
      },
    });

    if (!record) return null;

    const bidCountsRaw = await prisma.bid.groupBy({
      by: ['franchiseId'],
      where: { lot: { roomId: record.id } },
      _count: { id: true },
    });
    const bidCountByFranchise = new Map<string, number>();
    for (const row of bidCountsRaw) {
      bidCountByFranchise.set(row.franchiseId, row._count.id);
    }

    const room = new AuctionRoom({
      id: record.id,
      code: record.code,
      name: record.name,
      status: record.status as RoomStatus,
      currentRound: record.currentRound,
      settings: {
        purseLakhs: record.purseLakhs,
        minSquad: record.minSquad,
        maxSquad: record.maxSquad,
        maxOverseas: record.maxOverseas,
        bidTimerSeconds: record.bidTimerSeconds,
        rtmEnabled: record.rtmEnabled,
        rtmCardsPerTeam: record.rtmCardsPerTeam,
        poolMode: record.poolMode as PoolMode,
        maxFranchises: record.maxFranchises,
        isPublic: record.isPublic,
      },
      hostToken: record.hostToken,
      currentLotId: record.currentLotId,
      franchises: record.franchises.map((f) => ({
        id: f.id,
        code: f.code,
        name: f.name,
        shortName: f.shortName,
        primaryColor: f.primaryColor,
        secondaryColor: f.secondaryColor,
        ownerName: f.ownerName,
        sessionToken: f.sessionToken,
        isBot: f.isBot,
        botPersonality: (f.botPersonality as BotPersonality | null) ?? null,
        isConnected: f.isConnected,
        isReady: f.isReady,
        isHost: f.isHost,
        purseLeftLakhs: f.purseLeftLakhs,
        rtmCardsLeft: f.rtmCardsLeft,
      })),
      lots: record.lots.map((l) => ({
        id: l.id,
        playerId: l.playerId,
        player: toPlayerDTO(l.player),
        orderIndex: l.orderIndex,
        round: l.round,
        status: l.status as 'UPCOMING' | 'ACTIVE' | 'SOLD' | 'UNSOLD',
        currentBidLakhs: l.currentBidLakhs,
        winningFranchiseId: l.winningFranchiseId,
        bidCount: l.bidCount,
        soldViaRtm: l.soldViaRtm,
        soldAt: l.soldAt ? l.soldAt.toISOString() : null,
      })),
      chat: record.chatMessages.map((m): ChatMessageDTO => ({
        id: m.id,
        senderName: m.senderName,
        franchiseCode: m.franchiseCode,
        message: m.message,
        isSystem: m.isSystem,
        createdAt: m.createdAt.toISOString(),
      })),
      bidCountByFranchise,
      onBroadcast: this.onBroadcast,
      onChat: this.onChat,
    });

    this.rooms.set(code, room);
    return room;
  }

  public async listPublicRooms(): Promise<RoomSummaryDTO[]> {
    const records = await prisma.room.findMany({
      where: { isPublic: true },
      orderBy: { updatedAt: 'desc' },
      take: 20,
      include: {
        _count: { select: { franchises: true, lots: true } },
        lots: {
          where: { status: { in: ['SOLD', 'UNSOLD'] } },
          select: { id: true },
        },
      },
    });

    return records.map((r) => {
      const live = this.rooms.get(r.code);
      return {
        id: r.id,
        code: r.code,
        name: r.name,
        status: live ? live.status : (r.status as RoomStatus),
        franchiseCount: live ? live.getFranchiseCount() : r._count.franchises,
        maxFranchises: r.maxFranchises,
        poolMode: r.poolMode as PoolMode,
        purseLakhs: r.purseLakhs,
        rtmEnabled: r.rtmEnabled,
        totalLots: r._count.lots,
        completedLots: r.lots.length,
        createdAt: r.createdAt.toISOString(),
      };
    });
  }
}

export const auctionManager = new AuctionManager();
