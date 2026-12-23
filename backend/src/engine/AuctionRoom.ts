import crypto from 'node:crypto';
import type {
  AuctionLotDTO,
  AuctionSetCode,
  BidDTO,
  BidType,
  BotPersonality,
  BroadcastCall,
  ChatMessageDTO,
  FranchiseDTO,
  PlayerDTO,
  PlayerRole,
  RoomResultsDTO,
  RoomSettings,
  RoomStateDTO,
  RoomStatus,
  RtmStateDTO,
  SquadPlayerDTO,
} from '../../../shared/types';
import {
  BOT_OWNER_NAMES,
  FRANCHISE_BY_CODE,
  FRANCHISE_PRESETS,
  calculateMaxSafeBidLakhs,
  estimatePlayerMarketValueLakhs,
  evaluateFranchise,
  formatPrice,
  getBidIncrementLakhs,
  getJumpBidLakhs,
  getNextBidLakhs,
} from '../../../shared/constants';
import { prisma } from '../db';
import { decideBotBid, decideBotRtm, decideBotRtmCounter } from './AIBidder';

export type RoomBroadcaster = (roomCode: string, state: RoomStateDTO) => void;
export type ChatBroadcaster = (roomCode: string, msg: ChatMessageDTO) => void;

interface InternalFranchise {
  id: string;
  code: string;
  name: string;
  shortName: string;
  primaryColor: string;
  secondaryColor: string;
  ownerName: string;
  sessionToken: string;
  isBot: boolean;
  botPersonality: BotPersonality | null;
  isConnected: boolean;
  isReady: boolean;
  isHost: boolean;
  purseLeftLakhs: number;
  rtmCardsLeft: number;
}

interface InternalLot {
  id: string;
  playerId: string;
  player: PlayerDTO;
  orderIndex: number;
  round: number;
  status: 'UPCOMING' | 'ACTIVE' | 'SOLD' | 'UNSOLD';
  currentBidLakhs: number;
  winningFranchiseId: string | null;
  bidCount: number;
  soldViaRtm: boolean;
  soldAt: string | null;
}

export class AuctionRoom {
  public readonly id: string;
  public readonly code: string;
  public name: string;
  public status: RoomStatus;
  public currentRound: number;
  public settings: RoomSettings;
  public hostToken: string;

  private franchises = new Map<string, InternalFranchise>();
  private lots: InternalLot[] = [];
  private currentLotId: string | null = null;
  private currentBids: BidDTO[] = [];
  private highestBidderId: string | null = null;
  private passedFranchiseIds = new Set<string>();
  private broadcastCall: BroadcastCall = 'WAITING';
  private timerEndsAt: number | null = null;
  private timerPausedRemainingMs: number | null = null;
  private rtmState: RtmStateDTO | null = null;
  private lastOutcome: RoomStateDTO['lastOutcome'] = null;
  private chat: ChatMessageDTO[] = [];
  private bidCountByFranchise = new Map<string, number>();

  private tickInterval: NodeJS.Timeout | null = null;
  private advanceTimeout: NodeJS.Timeout | null = null;
  private botTimeouts: NodeJS.Timeout[] = [];
  private isAdvancing = false;
  private destroyed = false;

  private readonly onBroadcast: RoomBroadcaster;
  private readonly onChat: ChatBroadcaster;

  constructor(params: {
    id: string;
    code: string;
    name: string;
    status: RoomStatus;
    currentRound: number;
    settings: RoomSettings;
    hostToken: string;
    currentLotId: string | null;
    franchises: InternalFranchise[];
    lots: InternalLot[];
    chat: ChatMessageDTO[];
    bidCountByFranchise?: Map<string, number>;
    onBroadcast: RoomBroadcaster;
    onChat: ChatBroadcaster;
  }) {
    this.id = params.id;
    this.code = params.code;
    this.name = params.name;
    this.status = params.status;
    this.currentRound = params.currentRound;
    this.settings = params.settings;
    this.hostToken = params.hostToken;
    this.currentLotId = params.currentLotId;
    this.onBroadcast = params.onBroadcast;
    this.onChat = params.onChat;
    this.chat = params.chat;

    for (const f of params.franchises) {
      this.franchises.set(f.id, f);
    }
    this.lots = params.lots.sort((a, b) => a.orderIndex - b.orderIndex);
    if (params.bidCountByFranchise) {
      this.bidCountByFranchise = params.bidCountByFranchise;
    }

    // If hydrated from DB while LIVE/PAUSED/RTM, safely pause to avoid unexpected firing
    if (this.status === 'LIVE' || this.status === 'RTM') {
      this.status = 'PAUSED';
      this.timerPausedRemainingMs = this.settings.bidTimerSeconds * 1000;
      this.broadcastCall = 'WAITING';
    }
  }

  public destroy() {
    this.destroyed = true;
    this.clearTimers();
  }

  private clearTimers() {
    if (this.tickInterval) {
      clearInterval(this.tickInterval);
      this.tickInterval = null;
    }
    if (this.advanceTimeout) {
      clearTimeout(this.advanceTimeout);
      this.advanceTimeout = null;
    }
    this.clearBotTimers();
  }

  private clearBotTimers() {
    for (const t of this.botTimeouts) {
      clearTimeout(t);
    }
    this.botTimeouts = [];
  }

  public getFranchiseByToken(token: string): InternalFranchise | undefined {
    for (const f of this.franchises.values()) {
      if (f.sessionToken === token) return f;
    }
    return undefined;
  }

  public getFranchiseByCode(code: string): InternalFranchise | undefined {
    for (const f of this.franchises.values()) {
      if (f.code === code) return f;
    }
    return undefined;
  }

  public isHostToken(token: string): boolean {
    return this.hostToken === token;
  }

  public getFranchiseCount(): number {
    return this.franchises.size;
  }

  private getCurrentLot(): InternalLot | null {
    if (!this.currentLotId) return null;
    return this.lots.find((l) => l.id === this.currentLotId) ?? null;
  }

  private buildFranchiseDTOs(): FranchiseDTO[] {
    const squads = new Map<string, SquadPlayerDTO[]>();
    for (const f of this.franchises.values()) {
      squads.set(f.id, []);
    }

    for (const lot of this.lots) {
      if (lot.status === 'SOLD' && lot.winningFranchiseId && squads.has(lot.winningFranchiseId)) {
        squads.get(lot.winningFranchiseId)!.push({
          lotId: lot.id,
          player: lot.player,
          boughtForLakhs: lot.currentBidLakhs,
          soldViaRtm: lot.soldViaRtm,
          round: lot.round,
        });
      }
    }

    return Array.from(this.franchises.values()).map((f) => {
      const squad = squads.get(f.id) ?? [];
      const roleCounts: Record<PlayerRole, number> = { BAT: 0, BOWL: 0, AR: 0, WK: 0 };
      let overseasCount = 0;
      let totalSpentLakhs = 0;
      for (const s of squad) {
        roleCounts[s.player.role] += 1;
        if (s.player.isOverseas) overseasCount += 1;
        totalSpentLakhs += s.boughtForLakhs;
      }
      return {
        id: f.id,
        code: f.code,
        name: f.name,
        shortName: f.shortName,
        primaryColor: f.primaryColor,
        secondaryColor: f.secondaryColor,
        ownerName: f.ownerName,
        isBot: f.isBot,
        botPersonality: f.botPersonality,
        isConnected: f.isBot ? true : f.isConnected,
        isReady: f.isBot ? true : f.isReady,
        isHost: f.isHost,
        purseLeftLakhs: f.purseLeftLakhs,
        totalSpentLakhs,
        rtmCardsLeft: f.rtmCardsLeft,
        squadCount: squad.length,
        overseasCount,
        roleCounts,
        maxSafeBidLakhs: calculateMaxSafeBidLakhs(
          f.purseLeftLakhs,
          squad.length,
          this.settings.minSquad,
        ),
        squad,
      };
    });
  }

  public getState(): RoomStateDTO {
    const franchiseDTOs = this.buildFranchiseDTOs();
    const fMap = new Map(franchiseDTOs.map((f) => [f.id, f]));
    const currentLot = this.getCurrentLot();
    const hasBids = this.highestBidderId !== null;
    const nextBidLakhs = currentLot
      ? getNextBidLakhs(currentLot.currentBidLakhs, currentLot.player.basePriceLakhs, hasBids)
      : 0;
    const jumpBidLakhs = currentLot
      ? getJumpBidLakhs(currentLot.currentBidLakhs, currentLot.player.basePriceLakhs, hasBids)
      : 0;
    const bidIncrementLakhs = currentLot
      ? getBidIncrementLakhs(hasBids ? currentLot.currentBidLakhs : currentLot.player.basePriceLakhs)
      : 5;

    const toLotDTO = (lot: InternalLot): AuctionLotDTO => {
      const winner = lot.winningFranchiseId ? fMap.get(lot.winningFranchiseId) : undefined;
      return {
        id: lot.id,
        playerId: lot.playerId,
        player: lot.player,
        orderIndex: lot.orderIndex,
        round: lot.round,
        status: lot.status,
        currentBidLakhs: lot.currentBidLakhs,
        winningFranchiseId: lot.winningFranchiseId,
        winningFranchiseCode: winner?.code ?? null,
        winningFranchiseName: winner?.name ?? null,
        bidCount: lot.bidCount,
        soldViaRtm: lot.soldViaRtm,
        soldAt: lot.soldAt,
      };
    };

    let soldCount = 0;
    let unsoldCount = 0;
    let upcomingCount = 0;
    for (const l of this.lots) {
      if (l.status === 'SOLD') soldCount += 1;
      else if (l.status === 'UNSOLD') unsoldCount += 1;
      else if (l.status === 'UPCOMING') upcomingCount += 1;
    }

    return {
      id: this.id,
      code: this.code,
      name: this.name,
      status: this.status,
      currentRound: this.currentRound,
      settings: this.settings,
      franchises: franchiseDTOs,
      currentLot: currentLot ? toLotDTO(currentLot) : null,
      currentBids: this.currentBids.slice(-20),
      highestBidderId: this.highestBidderId,
      highestBidderCode: this.highestBidderId ? (fMap.get(this.highestBidderId)?.code ?? null) : null,
      nextBidLakhs,
      jumpBidLakhs,
      bidIncrementLakhs,
      timerEndsAt: this.timerEndsAt,
      timerPausedRemainingMs: this.timerPausedRemainingMs,
      broadcastCall: this.broadcastCall,
      passedFranchiseIds: Array.from(this.passedFranchiseIds),
      rtmState: this.rtmState,
      lastOutcome: this.lastOutcome,
      lots: this.lots.map(toLotDTO),
      stats: {
        totalLots: this.lots.length,
        soldCount,
        unsoldCount,
        upcomingCount,
        currentSet: (currentLot?.player.auctionSet as AuctionSetCode) ?? null,
      },
      chat: this.chat.slice(-60),
      serverTime: Date.now(),
    };
  }

  public getResults(): RoomResultsDTO {
    const franchiseDTOs = this.buildFranchiseDTOs();
    const evaluated = franchiseDTOs
      .map((f) => evaluateFranchise(f, this.settings.purseLakhs, this.settings.minSquad))
      .sort((a, b) => b.powerScore - a.powerScore || b.xiRating - a.xiRating);

    const rankings = evaluated.map((e, i) => ({
      rank: i + 1,
      ...e,
    }));

    const fMap = new Map(franchiseDTOs.map((f) => [f.id, f]));
    const soldLots = this.lots.filter((l) => l.status === 'SOLD' && l.winningFranchiseId);
    const unsoldLots = this.lots
      .filter((l) => l.status === 'UNSOLD')
      .map((l) => ({
        id: l.id,
        playerId: l.playerId,
        player: l.player,
        orderIndex: l.orderIndex,
        round: l.round,
        status: l.status,
        currentBidLakhs: l.currentBidLakhs,
        winningFranchiseId: null,
        winningFranchiseCode: null,
        winningFranchiseName: null,
        bidCount: l.bidCount,
        soldViaRtm: false,
        soldAt: null,
      }));

    let mostExpensive: RoomResultsDTO['awards']['mostExpensive'] = null;
    let biggestSteal: RoomResultsDTO['awards']['biggestSteal'] = null;
    let longestWar: RoomResultsDTO['awards']['longestWar'] = null;
    let totalSpentLakhs = 0;

    for (const l of soldLots) {
      totalSpentLakhs += l.currentBidLakhs;
      const winner = fMap.get(l.winningFranchiseId!)!;
      if (!mostExpensive || l.currentBidLakhs > mostExpensive.amountLakhs) {
        mostExpensive = {
          player: l.player,
          franchiseCode: winner.code,
          franchiseName: winner.name,
          amountLakhs: l.currentBidLakhs,
        };
      }
      if (!longestWar || l.bidCount > longestWar.bidCount) {
        longestWar = {
          player: l.player,
          franchiseCode: winner.code,
          franchiseName: winner.name,
          amountLakhs: l.currentBidLakhs,
          bidCount: l.bidCount,
        };
      }
      if (l.player.overallRating >= 82) {
        const expected = estimatePlayerMarketValueLakhs(
          l.player.overallRating,
          l.player.isOverseas,
          l.player.role,
        );
        const ratio = expected / Math.max(30, l.currentBidLakhs);
        if (!biggestSteal || ratio > biggestSteal.valueRatio) {
          biggestSteal = {
            player: l.player,
            franchiseCode: winner.code,
            franchiseName: winner.name,
            amountLakhs: l.currentBidLakhs,
            valueRatio: Number(ratio.toFixed(2)),
          };
        }
      }
    }

    let mostActiveBidder: RoomResultsDTO['awards']['mostActiveBidder'] = null;
    for (const [fId, totalBids] of this.bidCountByFranchise.entries()) {
      const f = fMap.get(fId);
      if (!f) continue;
      if (!mostActiveBidder || totalBids > mostActiveBidder.totalBids) {
        mostActiveBidder = {
          franchiseCode: f.code,
          franchiseName: f.name,
          totalBids,
        };
      }
    }

    return {
      roomCode: this.code,
      roomName: this.name,
      rankings,
      awards: {
        mostExpensive,
        biggestSteal,
        longestWar,
        mostActiveBidder,
      },
      unsoldPlayers: unsoldLots,
      totalSpentLakhs,
      totalSold: soldLots.length,
      totalUnsold: unsoldLots.length,
    };
  }

  private emitState() {
    if (this.destroyed) return;
    this.onBroadcast(this.code, this.getState());
  }

  public async addSystemMessage(message: string) {
    const msg = await prisma.chatMessage.create({
      data: {
        roomId: this.id,
        senderName: 'Auctioneer',
        franchiseCode: null,
        message,
        isSystem: true,
      },
    });
    const dto: ChatMessageDTO = {
      id: msg.id,
      senderName: msg.senderName,
      franchiseCode: msg.franchiseCode,
      message: msg.message,
      isSystem: true,
      createdAt: msg.createdAt.toISOString(),
    };
    this.chat.push(dto);
    if (this.chat.length > 100) this.chat.shift();
    this.onChat(this.code, dto);
  }

  public async addUserChat(franchise: InternalFranchise, rawMessage: string) {
    const message = rawMessage.trim().slice(0, 280);
    if (!message) return;
    const msg = await prisma.chatMessage.create({
      data: {
        roomId: this.id,
        senderName: franchise.ownerName,
        franchiseCode: franchise.code,
        message,
        isSystem: false,
      },
    });
    const dto: ChatMessageDTO = {
      id: msg.id,
      senderName: msg.senderName,
      franchiseCode: msg.franchiseCode,
      message: msg.message,
      isSystem: false,
      createdAt: msg.createdAt.toISOString(),
    };
    this.chat.push(dto);
    if (this.chat.length > 100) this.chat.shift();
    this.onChat(this.code, dto);
  }

  // === Lobby Management ===

  public async joinHuman(ownerName: string, franchiseCode: string): Promise<InternalFranchise> {
    if (this.status !== 'LOBBY') {
      throw new Error('Auction has already started.');
    }
    if (this.franchises.size >= this.settings.maxFranchises) {
      throw new Error('Room is full.');
    }
    const preset = FRANCHISE_BY_CODE[franchiseCode];
    if (!preset) {
      throw new Error('Invalid franchise selected.');
    }
    if (this.getFranchiseByCode(franchiseCode)) {
      throw new Error(`${preset.name} is already taken.`);
    }

    const sessionToken = crypto.randomBytes(24).toString('hex');
    const created = await prisma.franchise.create({
      data: {
        roomId: this.id,
        code: preset.code,
        name: preset.name,
        shortName: preset.shortName,
        primaryColor: preset.primaryColor,
        secondaryColor: preset.secondaryColor,
        ownerName: ownerName.trim().slice(0, 24) || 'Owner',
        sessionToken,
        isBot: false,
        isConnected: true,
        isReady: false,
        isHost: false,
        purseLeftLakhs: this.settings.purseLakhs,
        rtmCardsLeft: this.settings.rtmEnabled ? this.settings.rtmCardsPerTeam : 0,
      },
    });

    const f: InternalFranchise = {
      id: created.id,
      code: created.code,
      name: created.name,
      shortName: created.shortName,
      primaryColor: created.primaryColor,
      secondaryColor: created.secondaryColor,
      ownerName: created.ownerName,
      sessionToken: created.sessionToken,
      isBot: false,
      botPersonality: null,
      isConnected: true,
      isReady: false,
      isHost: false,
      purseLeftLakhs: created.purseLeftLakhs,
      rtmCardsLeft: created.rtmCardsLeft,
    };
    this.franchises.set(f.id, f);
    await this.addSystemMessage(`${f.ownerName} joined as ${f.name} (${f.code}).`);
    this.emitState();
    return f;
  }

  public async addBot(personality: BotPersonality = 'BALANCED', preferredCode?: string): Promise<InternalFranchise> {
    if (this.status !== 'LOBBY') {
      throw new Error('Can only add AI franchises in the lobby.');
    }
    if (this.franchises.size >= this.settings.maxFranchises) {
      throw new Error('Room is full.');
    }

    const usedCodes = new Set(Array.from(this.franchises.values()).map((f) => f.code));
    const preset =
      (preferredCode && !usedCodes.has(preferredCode) ? FRANCHISE_BY_CODE[preferredCode] : undefined) ??
      FRANCHISE_PRESETS.find((p) => !usedCodes.has(p.code));
    if (!preset) {
      throw new Error('No franchises available.');
    }

    const sessionToken = `bot_${crypto.randomBytes(16).toString('hex')}`;
    const created = await prisma.franchise.create({
      data: {
        roomId: this.id,
        code: preset.code,
        name: preset.name,
        shortName: preset.shortName,
        primaryColor: preset.primaryColor,
        secondaryColor: preset.secondaryColor,
        ownerName: BOT_OWNER_NAMES[personality],
        sessionToken,
        isBot: true,
        botPersonality: personality,
        isConnected: true,
        isReady: true,
        isHost: false,
        purseLeftLakhs: this.settings.purseLakhs,
        rtmCardsLeft: this.settings.rtmEnabled ? this.settings.rtmCardsPerTeam : 0,
      },
    });

    const f: InternalFranchise = {
      id: created.id,
      code: created.code,
      name: created.name,
      shortName: created.shortName,
      primaryColor: created.primaryColor,
      secondaryColor: created.secondaryColor,
      ownerName: created.ownerName,
      sessionToken: created.sessionToken,
      isBot: true,
      botPersonality: personality,
      isConnected: true,
      isReady: true,
      isHost: false,
      purseLeftLakhs: created.purseLeftLakhs,
      rtmCardsLeft: created.rtmCardsLeft,
    };
    this.franchises.set(f.id, f);
    this.emitState();
    return f;
  }

  public async removeFranchise(franchiseId: string) {
    if (this.status !== 'LOBBY') {
      throw new Error('Cannot remove franchises after auction starts.');
    }
    const f = this.franchises.get(franchiseId);
    if (!f) throw new Error('Franchise not found.');
    if (f.isHost) throw new Error('Cannot remove the host franchise.');
    await prisma.franchise.delete({ where: { id: f.id } });
    this.franchises.delete(f.id);
    this.emitState();
  }

  public async setReady(franchiseId: string, ready: boolean) {
    const f = this.franchises.get(franchiseId);
    if (!f) return;
    f.isReady = ready;
    await prisma.franchise.update({ where: { id: f.id }, data: { isReady: ready } });
    this.emitState();
  }

  public async setConnected(franchiseId: string, connected: boolean) {
    const f = this.franchises.get(franchiseId);
    if (!f || f.isBot) return;
    if (f.isConnected === connected) return;
    f.isConnected = connected;
    await prisma.franchise.update({ where: { id: f.id }, data: { isConnected: connected } }).catch(() => {});
    this.emitState();
  }

  // === Auction Lifecycle ===

  public async startAuction() {
    if (this.status !== 'LOBBY') {
      throw new Error('Auction already started.');
    }
    if (this.franchises.size < 2) {
      throw new Error('Need at least 2 franchises (or add AI bots) to start.');
    }
    this.status = 'LIVE';
    await prisma.room.update({ where: { id: this.id }, data: { status: 'LIVE' } });
    await this.addSystemMessage(`The auction hammer is live! ${this.lots.length} players in the pool.`);
    this.startTickLoop();
    await this.openNextLot();
  }

  public async pauseAuction() {
    if (this.status !== 'LIVE') return;
    this.clearBotTimers();
    this.timerPausedRemainingMs = this.timerEndsAt ? Math.max(1500, this.timerEndsAt - Date.now()) : this.settings.bidTimerSeconds * 1000;
    this.timerEndsAt = null;
    this.status = 'PAUSED';
    await prisma.room.update({ where: { id: this.id }, data: { status: 'PAUSED' } });
    await this.addSystemMessage('Auction paused by the host.');
    this.emitState();
  }

  public async resumeAuction() {
    if (this.status !== 'PAUSED') return;
    const remaining = this.timerPausedRemainingMs ?? this.settings.bidTimerSeconds * 1000;
    this.status = 'LIVE';
    this.timerPausedRemainingMs = null;
    if (!this.getCurrentLot()) {
      this.startTickLoop();
      await this.openNextLot();
      return;
    }
    this.timerEndsAt = Date.now() + remaining;
    await prisma.room.update({ where: { id: this.id }, data: { status: 'LIVE' } });
    await this.addSystemMessage('Auction resumed!');
    this.startTickLoop();
    this.emitState();
    this.scheduleBotBids();
  }

  public async forceHammerCurrentLot() {
    if (this.status === 'RTM') {
      await this.resolveRtmTimeout();
      return;
    }
    if (this.status !== 'LIVE' || this.isAdvancing) return;
    await this.finalizeCurrentLot();
  }

  public async startAcceleratedRound() {
    if (this.status !== 'ROUND_COMPLETE') {
      throw new Error('Not ready for accelerated round.');
    }
    const unsold = this.lots.filter((l) => l.status === 'UNSOLD');
    if (unsold.length === 0) {
      await this.completeAuction();
      return;
    }
    this.currentRound += 1;
    for (const l of unsold) {
      l.status = 'UPCOMING';
      l.round = this.currentRound;
      l.currentBidLakhs = 0;
      l.winningFranchiseId = null;
      l.bidCount = 0;
      await prisma.auctionLot.update({
        where: { id: l.id },
        data: {
          status: 'UPCOMING',
          round: this.currentRound,
          currentBidLakhs: 0,
          winningFranchiseId: null,
          bidCount: 0,
        },
      });
    }
    this.status = 'LIVE';
    await prisma.room.update({
      where: { id: this.id },
      data: { status: 'LIVE', currentRound: this.currentRound },
    });
    await this.addSystemMessage(
      `Accelerated Round ${this.currentRound} begins! ${unsold.length} unsold player${unsold.length === 1 ? '' : 's'} return to the podium.`,
    );
    this.startTickLoop();
    await this.openNextLot();
  }

  public async completeAuction() {
    this.clearTimers();
    this.status = 'COMPLETED';
    this.currentLotId = null;
    this.timerEndsAt = null;
    this.rtmState = null;
    this.broadcastCall = 'WAITING';
    await prisma.room.update({
      where: { id: this.id },
      data: { status: 'COMPLETED', currentLotId: null },
    });
    await this.addSystemMessage('Gavel down! The auction has concluded. Check the final leaderboard & Best XIs.');
    this.emitState();
  }

  private startTickLoop() {
    if (this.tickInterval) return;
    this.tickInterval = setInterval(() => {
      void this.onTick();
    }, 250);
  }

  private async onTick() {
    if (this.destroyed || this.isAdvancing) return;

    if (this.status === 'RTM' && this.rtmState) {
      if (Date.now() >= this.rtmState.endsAt) {
        await this.resolveRtmTimeout();
      }
      return;
    }

    if (this.status !== 'LIVE' || !this.timerEndsAt) return;

    const remaining = this.timerEndsAt - Date.now();
    const prevCall = this.broadcastCall;

    if (remaining <= 0) {
      await this.finalizeCurrentLot();
      return;
    }

    if (this.highestBidderId) {
      if (remaining <= 2800 && prevCall !== 'GOING_TWICE') {
        this.broadcastCall = 'GOING_TWICE';
        this.emitState();
      } else if (remaining <= 6000 && prevCall !== 'GOING_ONCE' && prevCall !== 'GOING_TWICE') {
        this.broadcastCall = 'GOING_ONCE';
        this.emitState();
      }
    } else if (remaining <= 3000 && prevCall !== 'GOING_TWICE') {
      this.broadcastCall = 'GOING_TWICE';
      this.emitState();
    }
  }

  private async openNextLot() {
    this.clearBotTimers();
    this.isAdvancing = false;
    this.rtmState = null;

    const nextLot = this.lots.find((l) => l.status === 'UPCOMING');
    if (!nextLot) {
      this.currentLotId = null;
      this.timerEndsAt = null;
      this.currentBids = [];
      this.highestBidderId = null;
      this.broadcastCall = 'WAITING';
      if (this.tickInterval) {
        clearInterval(this.tickInterval);
        this.tickInterval = null;
      }

      const unsoldCount = this.lots.filter((l) => l.status === 'UNSOLD').length;
      if (unsoldCount > 0 && this.currentRound === 1) {
        this.status = 'ROUND_COMPLETE';
        await prisma.room.update({
          where: { id: this.id },
          data: { status: 'ROUND_COMPLETE', currentLotId: null },
        });
        await this.addSystemMessage(
          `Main pool complete! ${unsoldCount} player${unsoldCount === 1 ? '' : 's'} went unsold. Host can launch Accelerated Round or finish.`,
        );
        this.emitState();
      } else {
        await this.completeAuction();
      }
      return;
    }

    nextLot.status = 'ACTIVE';
    nextLot.currentBidLakhs = nextLot.player.basePriceLakhs;
    nextLot.winningFranchiseId = null;
    nextLot.bidCount = 0;

    this.currentLotId = nextLot.id;
    this.currentBids = [];
    this.highestBidderId = null;
    this.passedFranchiseIds.clear();
    this.broadcastCall = 'OPENING';

    const timerSec = this.currentRound > 1 ? Math.min(this.settings.bidTimerSeconds, 10) : this.settings.bidTimerSeconds;
    this.timerEndsAt = Date.now() + timerSec * 1000;

    await Promise.all([
      prisma.auctionLot.update({
        where: { id: nextLot.id },
        data: { status: 'ACTIVE', currentBidLakhs: nextLot.player.basePriceLakhs },
      }),
      prisma.room.update({
        where: { id: this.id },
        data: { currentLotId: nextLot.id },
      }),
    ]);

    this.emitState();
    this.scheduleBotBids();
  }

  // === Bidding ===

  public async placeBid(franchiseId: string, requestedAmountLakhs?: number, bidType: BidType = 'NORMAL') {
    if (this.status !== 'LIVE' || this.isAdvancing) {
      throw new Error('Bidding is not active right now.');
    }
    const lot = this.getCurrentLot();
    if (!lot || lot.status !== 'ACTIVE') {
      throw new Error('No active player on the podium.');
    }
    const franchiseDTO = this.buildFranchiseDTOs().find((f) => f.id === franchiseId);
    if (!franchiseDTO) {
      throw new Error('Franchise not found.');
    }
    if (this.highestBidderId === franchiseId) {
      throw new Error('You already hold the highest bid.');
    }
    if (franchiseDTO.squadCount >= this.settings.maxSquad) {
      throw new Error('Your squad is already full.');
    }
    if (lot.player.isOverseas && franchiseDTO.overseasCount >= this.settings.maxOverseas) {
      throw new Error(`Overseas cap (${this.settings.maxOverseas}) reached.`);
    }

    const hasBids = this.highestBidderId !== null;
    const minNext = getNextBidLakhs(lot.currentBidLakhs, lot.player.basePriceLakhs, hasBids);
    const amount = requestedAmountLakhs && requestedAmountLakhs > minNext ? requestedAmountLakhs : minNext;

    if (amount > franchiseDTO.maxSafeBidLakhs) {
      throw new Error(
        `Exceeds max safe bid (${formatPrice(franchiseDTO.maxSafeBidLakhs)}) keeping mandatory squad reserve.`,
      );
    }

    // Apply bid synchronously before awaiting DB
    const previousHighest = this.highestBidderId;
    lot.currentBidLakhs = amount;
    lot.winningFranchiseId = franchiseId;
    lot.bidCount += 1;
    this.highestBidderId = franchiseId;
    this.passedFranchiseIds.delete(franchiseId);
    this.broadcastCall = 'BIDDING';

    this.bidCountByFranchise.set(franchiseId, (this.bidCountByFranchise.get(franchiseId) ?? 0) + 1);

    const resetSeconds = lot.bidCount === 1 ? Math.min(this.settings.bidTimerSeconds, 12) : Math.min(this.settings.bidTimerSeconds, 10);
    this.timerEndsAt = Date.now() + resetSeconds * 1000;

    const saved = await prisma.bid.create({
      data: {
        lotId: lot.id,
        franchiseId,
        amountLakhs: amount,
        type: bidType,
      },
    });
    await prisma.auctionLot.update({
      where: { id: lot.id },
      data: {
        currentBidLakhs: amount,
        winningFranchiseId: franchiseId,
        bidCount: lot.bidCount,
      },
    });

    const bidDto: BidDTO = {
      id: saved.id,
      lotId: lot.id,
      franchiseId,
      franchiseCode: franchiseDTO.code,
      franchiseShortName: franchiseDTO.shortName,
      amountLakhs: amount,
      type: bidType,
      createdAt: saved.createdAt.toISOString(),
    };
    this.currentBids.push(bidDto);

    if (bidType === 'JUMP') {
      void this.addSystemMessage(`${franchiseDTO.code} fires a JUMP BID to ${formatPrice(amount)} on ${lot.player.name}!`);
    } else if (lot.bidCount === 8 && previousHighest) {
      const prev = this.franchises.get(previousHighest);
      if (prev) {
        void this.addSystemMessage(`Bidding war erupts between ${prev.code} and ${franchiseDTO.code} for ${lot.player.name}!`);
      }
    }

    this.emitState();
    this.scheduleBotBids();
  }

  public async passLot(franchiseId: string) {
    if (this.status !== 'LIVE' || this.isAdvancing) return;
    if (this.highestBidderId === franchiseId) return;
    this.passedFranchiseIds.add(franchiseId);

    const dtos = this.buildFranchiseDTOs();
    const lot = this.getCurrentLot();
    if (!lot) return;

    const eligibleRemaining = dtos.filter((f) => {
      if (f.id === this.highestBidderId) return false;
      if (this.passedFranchiseIds.has(f.id)) return false;
      if (f.squadCount >= this.settings.maxSquad) return false;
      if (lot.player.isOverseas && f.overseasCount >= this.settings.maxOverseas) return false;
      const minNext = getNextBidLakhs(lot.currentBidLakhs, lot.player.basePriceLakhs, this.highestBidderId !== null);
      return f.maxSafeBidLakhs >= minNext;
    });

    if (eligibleRemaining.length === 0) {
      if (!this.highestBidderId) {
        await this.finalizeCurrentLot();
        return;
      } else if (this.timerEndsAt && this.timerEndsAt - Date.now() > 2600) {
        this.timerEndsAt = Date.now() + 2600;
        this.broadcastCall = 'GOING_TWICE';
      }
    }

    this.emitState();
  }

  private scheduleBotBids() {
    this.clearBotTimers();
    if (this.destroyed || this.status !== 'LIVE' || this.isAdvancing) return;
    const lot = this.getCurrentLot();
    if (!lot || lot.status !== 'ACTIVE') return;

    const dtos = this.buildFranchiseDTOs();
    const lotsRemaining = this.lots.filter((l) => l.status === 'UPCOMING').length + 1;
    const hasBids = this.highestBidderId !== null;
    const currentBidSnapshot = lot.currentBidLakhs;
    const bidCountSnapshot = lot.bidCount;

    const candidates: { franchiseId: string; delayMs: number; jump: boolean }[] = [];
    for (const f of dtos) {
      if (!f.isBot) continue;
      if (this.passedFranchiseIds.has(f.id)) continue;
      const decision = decideBotBid({
        franchise: f,
        player: lot.player,
        settings: this.settings,
        currentBidLakhs: lot.currentBidLakhs,
        hasBids,
        isHighestBidder: this.highestBidderId === f.id,
        lotsRemaining,
        totalLots: this.lots.length,
        lotSeed: lot.orderIndex * 31 + this.currentRound * 97,
      });
      if (decision.shouldBid) {
        candidates.push({ franchiseId: f.id, delayMs: decision.delayMs, jump: decision.jump });
      }
    }

    if (candidates.length === 0) return;

    // Pick the fastest eager bot (and occasionally a backup) so bids feel crisp & natural
    candidates.sort((a, b) => a.delayMs - b.delayMs);
    const chosen = candidates[0];

    const t = setTimeout(async () => {
      if (this.destroyed || this.status !== 'LIVE' || this.isAdvancing) return;
      const activeLot = this.getCurrentLot();
      if (!activeLot || activeLot.id !== lot.id) return;
      if (activeLot.bidCount !== bidCountSnapshot || activeLot.currentBidLakhs !== currentBidSnapshot) return;
      if (this.highestBidderId === chosen.franchiseId) return;
      try {
        const jumpAmt = chosen.jump
          ? getJumpBidLakhs(activeLot.currentBidLakhs, activeLot.player.basePriceLakhs, activeLot.bidCount > 0)
          : undefined;
        await this.placeBid(chosen.franchiseId, jumpAmt, chosen.jump ? 'JUMP' : 'NORMAL');
      } catch {
        // Ignore stale bot bid errors safely
      }
    }, chosen.delayMs);
    this.botTimeouts.push(t);
  }

  // === Hammer / RTM Resolution ===

  private async finalizeCurrentLot() {
    if (this.isAdvancing) return;
    this.clearBotTimers();
    const lot = this.getCurrentLot();
    if (!lot) return;

    // If no bids, mark UNSOLD immediately
    if (!this.highestBidderId) {
      this.isAdvancing = true;
      lot.status = 'UNSOLD';
      this.broadcastCall = 'UNSOLD';
      this.timerEndsAt = null;
      this.lastOutcome = {
        lotId: lot.id,
        playerName: lot.player.name,
        status: 'UNSOLD',
        amountLakhs: lot.player.basePriceLakhs,
        franchiseCode: null,
        franchiseName: null,
        soldViaRtm: false,
        timestamp: Date.now(),
      };
      await prisma.auctionLot.update({
        where: { id: lot.id },
        data: { status: 'UNSOLD', winningFranchiseId: null, currentBidLakhs: 0 },
      });
      await this.addSystemMessage(`${lot.player.name} goes UNSOLD.`);
      this.emitState();
      this.scheduleNextLot(2300);
      return;
    }

    // Check RTM eligibility (optional IPL 2025 style final counter-raise!)
    if (this.settings.rtmEnabled && lot.player.previousFranchiseCode) {
      const winner = this.franchises.get(this.highestBidderId);
      const rtmDTO = this.buildFranchiseDTOs().find(
        (f) => f.code === lot.player.previousFranchiseCode,
      );
      if (
        rtmDTO &&
        winner &&
        rtmDTO.id !== winner.id &&
        rtmDTO.rtmCardsLeft > 0 &&
        rtmDTO.squadCount < this.settings.maxSquad &&
        (!lot.player.isOverseas || rtmDTO.overseasCount < this.settings.maxOverseas) &&
        rtmDTO.maxSafeBidLakhs >= lot.currentBidLakhs
      ) {
        this.status = 'RTM';
        this.broadcastCall = 'RTM_DECISION';
        this.timerEndsAt = null;
        this.rtmState = {
          phase: 'DECISION',
          lotId: lot.id,
          playerName: lot.player.name,
          originalWinnerFranchiseId: winner.id,
          originalWinnerCode: winner.code,
          rtmFranchiseId: rtmDTO.id,
          rtmFranchiseCode: rtmDTO.code,
          matchedAmountLakhs: lot.currentBidLakhs,
          currentAmountLakhs: lot.currentBidLakhs,
          endsAt: Date.now() + 10000,
        };
        await this.addSystemMessage(
          `RTM ALERT! ${rtmDTO.name} can exercise Right To Match for ${lot.player.name} at ${formatPrice(lot.currentBidLakhs)}.`,
        );
        this.emitState();
        this.scheduleBotRtmAction();
        return;
      }
    }

    await this.completeSale(lot, this.highestBidderId, lot.currentBidLakhs, false);
  }

  public async handleRtmAction(
    franchiseId: string,
    action: 'INVOKE' | 'PASS' | 'COUNTER' | 'MATCH' | 'FOLD',
    counterAmountLakhs?: number,
  ) {
    if (this.status !== 'RTM' || !this.rtmState) {
      throw new Error('No RTM window is currently open.');
    }
    const rtm = this.rtmState;
    const lot = this.getCurrentLot();
    if (!lot) throw new Error('Active lot missing.');
    this.clearBotTimers();

    if (rtm.phase === 'DECISION') {
      if (franchiseId !== rtm.rtmFranchiseId) throw new Error('Not your RTM decision.');
      if (action === 'PASS') {
        await this.completeSale(lot, rtm.originalWinnerFranchiseId, rtm.matchedAmountLakhs, false);
        return;
      }
      if (action === 'INVOKE') {
        // Open counter window for original winner (IPL 2025 style!)
        const origWinner = this.buildFranchiseDTOs().find((f) => f.id === rtm.originalWinnerFranchiseId);
        const minCounter = rtm.matchedAmountLakhs + getBidIncrementLakhs(rtm.matchedAmountLakhs);
        if (!origWinner || origWinner.maxSafeBidLakhs < minCounter) {
          // Original winner cannot raise further -> immediate RTM sale!
          await this.completeSale(lot, rtm.rtmFranchiseId, rtm.matchedAmountLakhs, true);
          return;
        }
        this.rtmState = {
          ...rtm,
          phase: 'COUNTER',
          endsAt: Date.now() + 10000,
        };
        this.broadcastCall = 'RTM_COUNTER';
        await this.addSystemMessage(
          `${rtm.rtmFranchiseCode} plays RTM! ${rtm.originalWinnerCode} may make one final counter-raise.`,
        );
        this.emitState();
        this.scheduleBotRtmAction();
        return;
      }
    }

    if (rtm.phase === 'COUNTER') {
      if (franchiseId !== rtm.originalWinnerFranchiseId) throw new Error('Not your counter decision.');
      if (action === 'PASS') {
        await this.completeSale(lot, rtm.rtmFranchiseId, rtm.matchedAmountLakhs, true);
        return;
      }
      if (action === 'COUNTER') {
        const origWinner = this.buildFranchiseDTOs().find((f) => f.id === rtm.originalWinnerFranchiseId);
        const minCounter = rtm.matchedAmountLakhs + getBidIncrementLakhs(rtm.matchedAmountLakhs);
        const raiseTo = counterAmountLakhs && counterAmountLakhs >= minCounter ? counterAmountLakhs : minCounter;
        if (!origWinner || raiseTo > origWinner.maxSafeBidLakhs) {
          throw new Error('Counter-raise exceeds your max safe bid.');
        }

        await prisma.bid.create({
          data: {
            lotId: lot.id,
            franchiseId: origWinner.id,
            amountLakhs: raiseTo,
            type: 'RTM_COUNTER',
          },
        });
        lot.bidCount += 1;

        const rtmFranchise = this.buildFranchiseDTOs().find((f) => f.id === rtm.rtmFranchiseId);
        if (!rtmFranchise || rtmFranchise.maxSafeBidLakhs < raiseTo) {
          await this.completeSale(lot, origWinner.id, raiseTo, false);
          return;
        }

        this.rtmState = {
          ...rtm,
          phase: 'MATCH',
          currentAmountLakhs: raiseTo,
          endsAt: Date.now() + 10000,
        };
        this.broadcastCall = 'RTM_MATCH';
        await this.addSystemMessage(
          `${origWinner.code} raises the stakes to ${formatPrice(raiseTo)}! Final call for ${rtm.rtmFranchiseCode}.`,
        );
        this.emitState();
        this.scheduleBotRtmAction();
        return;
      }
    }

    if (rtm.phase === 'MATCH') {
      if (franchiseId !== rtm.rtmFranchiseId) throw new Error('Not your final RTM call.');
      if (action === 'FOLD') {
        await this.completeSale(lot, rtm.originalWinnerFranchiseId, rtm.currentAmountLakhs, false);
        return;
      }
      if (action === 'MATCH') {
        await this.completeSale(lot, rtm.rtmFranchiseId, rtm.currentAmountLakhs, true);
        return;
      }
    }

    throw new Error('Invalid RTM action.');
  }

  private async resolveRtmTimeout() {
    if (this.status !== 'RTM' || !this.rtmState) return;
    const rtm = this.rtmState;
    const lot = this.getCurrentLot();
    if (!lot) return;

    if (rtm.phase === 'DECISION') {
      await this.completeSale(lot, rtm.originalWinnerFranchiseId, rtm.matchedAmountLakhs, false);
    } else if (rtm.phase === 'COUNTER') {
      await this.completeSale(lot, rtm.rtmFranchiseId, rtm.matchedAmountLakhs, true);
    } else {
      await this.completeSale(lot, rtm.originalWinnerFranchiseId, rtm.currentAmountLakhs, false);
    }
  }

  private scheduleBotRtmAction() {
    if (!this.rtmState) return;
    const rtm = this.rtmState;
    const lot = this.getCurrentLot();
    if (!lot) return;

    const dtos = this.buildFranchiseDTOs();
    const lotsRemaining = this.lots.filter((l) => l.status === 'UPCOMING').length + 1;

    if (rtm.phase === 'DECISION') {
      const f = dtos.find((x) => x.id === rtm.rtmFranchiseId);
      if (!f?.isBot) return;
      const invoke = decideBotRtm({
        franchise: f,
        player: lot.player,
        settings: this.settings,
        matchedAmountLakhs: rtm.matchedAmountLakhs,
        lotsRemaining,
        totalLots: this.lots.length,
        lotSeed: lot.orderIndex * 41,
      });
      const t = setTimeout(() => {
        void this.handleRtmAction(f.id, invoke ? 'INVOKE' : 'PASS').catch(() => {});
      }, 1900 + Math.random() * 1200);
      this.botTimeouts.push(t);
    } else if (rtm.phase === 'COUNTER') {
      const f = dtos.find((x) => x.id === rtm.originalWinnerFranchiseId);
      if (!f?.isBot) return;
      const counter = decideBotRtmCounter({
        franchise: f,
        player: lot.player,
        settings: this.settings,
        matchedAmountLakhs: rtm.matchedAmountLakhs,
        nextIncrementLakhs: getBidIncrementLakhs(rtm.matchedAmountLakhs),
        lotsRemaining,
        totalLots: this.lots.length,
        lotSeed: lot.orderIndex * 53,
      });
      const t = setTimeout(() => {
        void this.handleRtmAction(f.id, counter ? 'COUNTER' : 'PASS', counter ?? undefined).catch(() => {});
      }, 1900 + Math.random() * 1200);
      this.botTimeouts.push(t);
    } else if (rtm.phase === 'MATCH') {
      const f = dtos.find((x) => x.id === rtm.rtmFranchiseId);
      if (!f?.isBot) return;
      const match = decideBotRtm({
        franchise: f,
        player: lot.player,
        settings: this.settings,
        matchedAmountLakhs: rtm.currentAmountLakhs,
        lotsRemaining,
        totalLots: this.lots.length,
        lotSeed: lot.orderIndex * 61,
      });
      const t = setTimeout(() => {
        void this.handleRtmAction(f.id, match ? 'MATCH' : 'FOLD').catch(() => {});
      }, 1900 + Math.random() * 1200);
      this.botTimeouts.push(t);
    }
  }

  private async completeSale(lot: InternalLot, winnerId: string, amountLakhs: number, soldViaRtm: boolean) {
    this.isAdvancing = true;
    this.clearBotTimers();
    const winner = this.franchises.get(winnerId);
    if (!winner) return;

    winner.purseLeftLakhs = Math.max(0, winner.purseLeftLakhs - amountLakhs);
    if (soldViaRtm) {
      winner.rtmCardsLeft = Math.max(0, winner.rtmCardsLeft - 1);
    }

    lot.status = 'SOLD';
    lot.winningFranchiseId = winner.id;
    lot.currentBidLakhs = amountLakhs;
    lot.soldViaRtm = soldViaRtm;
    lot.soldAt = new Date().toISOString();

    this.status = 'LIVE';
    this.rtmState = null;
    this.timerEndsAt = null;
    this.broadcastCall = 'SOLD';
    this.lastOutcome = {
      lotId: lot.id,
      playerName: lot.player.name,
      status: 'SOLD',
      amountLakhs,
      franchiseCode: winner.code,
      franchiseName: winner.name,
      soldViaRtm,
      timestamp: Date.now(),
    };

    await prisma.$transaction([
      prisma.franchise.update({
        where: { id: winner.id },
        data: {
          purseLeftLakhs: winner.purseLeftLakhs,
          rtmCardsLeft: winner.rtmCardsLeft,
        },
      }),
      prisma.auctionLot.update({
        where: { id: lot.id },
        data: {
          status: 'SOLD',
          winningFranchiseId: winner.id,
          currentBidLakhs: amountLakhs,
          soldViaRtm,
          soldAt: new Date(lot.soldAt),
          bidCount: lot.bidCount,
        },
      }),
      prisma.room.update({
        where: { id: this.id },
        data: { status: 'LIVE' },
      }),
    ]);

    if (soldViaRtm) {
      await prisma.bid.create({
        data: {
          lotId: lot.id,
          franchiseId: winner.id,
          amountLakhs,
          type: 'RTM_MATCH',
        },
      });
    }

    await this.addSystemMessage(
      `SOLD${soldViaRtm ? ' (via RTM)' : ''}! ${lot.player.name} goes to ${winner.name} for ${formatPrice(amountLakhs)}!`,
    );
    this.emitState();
    this.scheduleNextLot(3000);
  }

  private scheduleNextLot(delayMs: number) {
    if (this.advanceTimeout) clearTimeout(this.advanceTimeout);
    this.advanceTimeout = setTimeout(() => {
      if (this.destroyed || this.status === 'PAUSED' || this.status === 'COMPLETED') return;
      void this.openNextLot();
    }, delayMs);
  }
}
