import type {
  BotPersonality,
  FranchiseDTO,
  PlayerDTO,
  PlayerRole,
  RoomSettings,
} from '../../../shared/types';
import {
  estimatePlayerMarketValueLakhs,
  getNextBidLakhs,
} from '../../../shared/constants';

export interface AIBidDecision {
  shouldBid: boolean;
  delayMs: number;
  jump: boolean;
  maxWillingLakhs: number;
}

const ROLE_TARGETS: Record<PlayerRole, number> = {
  WK: 2,
  BAT: 5,
  AR: 4,
  BOWL: 5,
};

function computeNeedMultiplier(franchise: FranchiseDTO, player: PlayerDTO, settings: RoomSettings): number {
  const current = franchise.roleCounts[player.role] ?? 0;
  const target = ROLE_TARGETS[player.role];
  const slotsLeft = Math.max(1, settings.maxSquad - franchise.squadCount);

  let need = 1.0;
  if (current === 0) {
    // Urgent need for first player in role (especially WK/AR)
    need = player.role === 'WK' ? 1.24 : player.role === 'AR' ? 1.2 : 1.15;
  } else if (current < target) {
    need = 1.06 + (target - current) * 0.03;
  } else if (current >= target + 1) {
    need = 0.72;
  } else {
    need = 0.85;
  }

  // Overseas slot scarcity check
  if (player.isOverseas) {
    const overseasLeft = settings.maxOverseas - franchise.overseasCount;
    if (overseasLeft <= 0) return 0;
    if (overseasLeft <= 2 && player.overallRating < 87) {
      need *= 0.7;
    }
  }

  // Late squad filling urgency
  if (franchise.squadCount < settings.minSquad && slotsLeft <= 6) {
    need *= 1.12;
  }

  return need;
}

function personalityFactor(personality: BotPersonality | null, player: PlayerDTO, lotsProgress: number): number {
  switch (personality) {
    case 'AGGRESSIVE':
      return player.overallRating >= 88 ? 1.24 : 1.08;
    case 'VALUE_HUNTER':
      return lotsProgress > 0.55 ? 1.08 : 0.84;
    case 'YOUTH_FOCUSED':
      return player.age <= 25 ? 1.26 : player.age >= 34 ? 0.82 : 0.96;
    case 'BALANCED':
    default:
      return 1.0;
  }
}

/**
 * Deterministic valuation ceiling for a bot considering a specific player.
 * Uses a tiny stable jitter seeded per-franchise+player so bots don't bid identically.
 */
export function computeBotValuationLakhs(
  franchise: FranchiseDTO,
  player: PlayerDTO,
  settings: RoomSettings,
  lotsRemaining: number,
  totalLots: number,
  jitterSeed = 0,
): number {
  if (franchise.squadCount >= settings.maxSquad) return 0;
  if (player.isOverseas && franchise.overseasCount >= settings.maxOverseas) return 0;

  const baseMarket = estimatePlayerMarketValueLakhs(
    player.overallRating,
    player.isOverseas,
    player.role,
  );

  // Adjust for room purse scale relative to default ₹100 Cr
  const purseScale = settings.purseLakhs / 10000;
  const scaledMarket = baseMarket * Math.max(0.55, Math.min(1.4, purseScale));

  const lotsProgress = totalLots > 0 ? 1 - lotsRemaining / totalLots : 0.5;
  const need = computeNeedMultiplier(franchise, player, settings);
  const personality = personalityFactor(franchise.botPersonality, player, lotsProgress);

  // Stable pseudo-random jitter in range [0.88, 1.16]
  const rawHash = Math.sin(jitterSeed * 12.9898 + player.overallRating * 78.233) * 43758.5453;
  const frac = rawHash - Math.floor(rawHash);
  const jitter = 0.88 + frac * 0.28;

  // Dynamic purse awareness: preserve enough per remaining target slot
  const remainingTargetSlots = Math.max(1, settings.minSquad - franchise.squadCount);
  const avgPursePerSlot = franchise.purseLeftLakhs / remainingTargetSlots;
  const maxShareOfPurse =
    player.overallRating >= 93
      ? Math.min(franchise.maxSafeBidLakhs, Math.max(avgPursePerSlot * 3.1, franchise.purseLeftLakhs * 0.34))
      : player.overallRating >= 89
        ? Math.min(franchise.maxSafeBidLakhs, Math.max(avgPursePerSlot * 2.3, franchise.purseLeftLakhs * 0.25))
        : Math.min(franchise.maxSafeBidLakhs, Math.max(avgPursePerSlot * 1.65, franchise.purseLeftLakhs * 0.16));

  const valuation = Math.round((scaledMarket * need * personality * jitter) / 5) * 5;
  return Math.max(0, Math.min(franchise.maxSafeBidLakhs, maxShareOfPurse, valuation));
}

export function decideBotBid(params: {
  franchise: FranchiseDTO;
  player: PlayerDTO;
  settings: RoomSettings;
  currentBidLakhs: number;
  hasBids: boolean;
  isHighestBidder: boolean;
  lotsRemaining: number;
  totalLots: number;
  lotSeed: number;
}): AIBidDecision {
  const {
    franchise,
    player,
    settings,
    currentBidLakhs,
    hasBids,
    isHighestBidder,
    lotsRemaining,
    totalLots,
    lotSeed,
  } = params;

  if (!franchise.isBot || isHighestBidder) {
    return { shouldBid: false, delayMs: 0, jump: false, maxWillingLakhs: 0 };
  }

  const nextBid = getNextBidLakhs(currentBidLakhs, player.basePriceLakhs, hasBids);
  if (nextBid > franchise.maxSafeBidLakhs) {
    return { shouldBid: false, delayMs: 0, jump: false, maxWillingLakhs: 0 };
  }

  const franchiseHash = franchise.code
    .split('')
    .reduce((acc, ch) => acc + ch.charCodeAt(0) * 17, 0);

  const maxWillingLakhs = computeBotValuationLakhs(
    franchise,
    player,
    settings,
    lotsRemaining,
    totalLots,
    lotSeed + franchiseHash,
  );

  if (nextBid > maxWillingLakhs) {
    return { shouldBid: false, delayMs: 0, jump: false, maxWillingLakhs };
  }

  // Natural hesitation curve: more decisive when price is far below valuation
  const headroomRatio = (maxWillingLakhs - nextBid) / Math.max(100, maxWillingLakhs);
  const baseDelay = headroomRatio > 0.45 ? 900 : headroomRatio > 0.2 ? 1500 : 2100;
  const delayMs = Math.round(baseDelay + Math.random() * 1400);

  // Occasionally jump-bid on superstars when aggressive and far below valuation
  const jump =
    franchise.botPersonality === 'AGGRESSIVE' &&
    player.overallRating >= 90 &&
    headroomRatio > 0.48 &&
    Math.random() < 0.22;

  return {
    shouldBid: true,
    delayMs,
    jump,
    maxWillingLakhs,
  };
}

export function decideBotRtm(params: {
  franchise: FranchiseDTO;
  player: PlayerDTO;
  settings: RoomSettings;
  matchedAmountLakhs: number;
  lotsRemaining: number;
  totalLots: number;
  lotSeed: number;
}): boolean {
  const { franchise, player, settings, matchedAmountLakhs, lotsRemaining, totalLots, lotSeed } = params;
  if (!franchise.isBot || franchise.rtmCardsLeft <= 0) return false;
  if (matchedAmountLakhs > franchise.maxSafeBidLakhs) return false;

  const franchiseHash = franchise.code
    .split('')
    .reduce((acc, ch) => acc + ch.charCodeAt(0) * 17, 0);

  const valuation = computeBotValuationLakhs(
    franchise,
    player,
    settings,
    lotsRemaining,
    totalLots,
    lotSeed + franchiseHash,
  );

  // Slightly more willing to use RTM on a club icon if price <= 108% of fair value
  return matchedAmountLakhs <= valuation * 1.08 && player.overallRating >= 84;
}

export function decideBotRtmCounter(params: {
  franchise: FranchiseDTO;
  player: PlayerDTO;
  settings: RoomSettings;
  matchedAmountLakhs: number;
  nextIncrementLakhs: number;
  lotsRemaining: number;
  totalLots: number;
  lotSeed: number;
}): number | null {
  const { franchise, player, settings, matchedAmountLakhs, nextIncrementLakhs, lotsRemaining, totalLots, lotSeed } = params;
  const franchiseHash = franchise.code
    .split('')
    .reduce((acc, ch) => acc + ch.charCodeAt(0) * 17, 0);
  const valuation = computeBotValuationLakhs(
    franchise,
    player,
    settings,
    lotsRemaining,
    totalLots,
    lotSeed + franchiseHash,
  );
  const counterBid = matchedAmountLakhs + nextIncrementLakhs * (franchise.botPersonality === 'AGGRESSIVE' ? 2 : 1);
  if (counterBid <= Math.min(franchise.maxSafeBidLakhs, valuation * 1.05)) {
    return counterBid;
  }
  return null;
}
