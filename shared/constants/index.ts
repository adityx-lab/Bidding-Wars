import type {
  AuctionSetCode,
  BotPersonality,
  FranchisePreset,
  FranchiseResultDTO,
  FranchiseDTO,
  PlayerRole,
  RoomSettings,
  SquadPlayerDTO,
} from '../types';

export const MIN_BASE_PRICE_LAKHS = 30;

export const DEFAULT_ROOM_SETTINGS: RoomSettings = {
  purseLakhs: 10000, // ₹100.00 Cr
  minSquad: 11,
  maxSquad: 18,
  maxOverseas: 8,
  bidTimerSeconds: 15,
  rtmEnabled: true,
  rtmCardsPerTeam: 1,
  poolMode: 'QUICK',
  maxFranchises: 8,
  isPublic: true,
};

export const FRANCHISE_PRESETS: FranchisePreset[] = [
  {
    code: 'MUM',
    name: 'Mumbai Mavericks',
    shortName: 'MUM',
    city: 'Mumbai',
    primaryColor: '#0B63CE',
    secondaryColor: '#F59E0B',
    accentColor: '#60A5FA',
    tagline: 'Blue & Gold Dynasty',
  },
  {
    code: 'CHE',
    name: 'Chennai Monarchs',
    shortName: 'CHE',
    city: 'Chennai',
    primaryColor: '#EAB308',
    secondaryColor: '#1E3A8A',
    accentColor: '#FDE047',
    tagline: 'Yellow Storm Rising',
  },
  {
    code: 'BLR',
    name: 'Bengaluru Blaze',
    shortName: 'BLR',
    city: 'Bengaluru',
    primaryColor: '#DC2626',
    secondaryColor: '#111827',
    accentColor: '#F87171',
    tagline: 'Play Bold. Bid Bigger.',
  },
  {
    code: 'KOL',
    name: 'Kolkata Knights',
    shortName: 'KOL',
    city: 'Kolkata',
    primaryColor: '#2E1F47',
    secondaryColor: '#EAB308',
    accentColor: '#FBBF24',
    tagline: 'Relentless Firepower',
  },
  {
    code: 'HYD',
    name: 'Hyderabad Sunrisers',
    shortName: 'HYD',
    city: 'Hyderabad',
    primaryColor: '#EA580C',
    secondaryColor: '#18181B',
    accentColor: '#FB923C',
    tagline: 'Orange Fury Unleashed',
  },
  {
    code: 'RAJ',
    name: 'Rajasthan Royals',
    shortName: 'RAJ',
    city: 'Jaipur',
    primaryColor: '#DB2777',
    secondaryColor: '#1E3A8A',
    accentColor: '#F472B6',
    tagline: 'Hall of Champions',
  },
  {
    code: 'DEL',
    name: 'Delhi Capitals',
    shortName: 'DEL',
    city: 'Delhi',
    primaryColor: '#2563EB',
    secondaryColor: '#DC2626',
    accentColor: '#93C5FD',
    tagline: 'Roar From The Capital',
  },
  {
    code: 'PUN',
    name: 'Punjab Kings',
    shortName: 'PUN',
    city: 'Mohali',
    primaryColor: '#B91C1C',
    secondaryColor: '#CBD5E1',
    accentColor: '#FCA5A5',
    tagline: 'Fearless Finishers',
  },
  {
    code: 'GUJ',
    name: 'Gujarat Titans',
    shortName: 'GUJ',
    city: 'Ahmedabad',
    primaryColor: '#0F766E',
    secondaryColor: '#D97706',
    accentColor: '#5EEAD4',
    tagline: 'Built For Finals',
  },
  {
    code: 'LUC',
    name: 'Lucknow Nawabs',
    shortName: 'LUC',
    city: 'Lucknow',
    primaryColor: '#0284C7',
    secondaryColor: '#F97316',
    accentColor: '#7DD3FC',
    tagline: 'Royal Precision',
  },
];

export const FRANCHISE_BY_CODE: Record<string, FranchisePreset> = Object.fromEntries(
  FRANCHISE_PRESETS.map((f) => [f.code, f]),
);

export const AUCTION_SETS: { code: AuctionSetCode; label: string; shortLabel: string; description: string }[] = [
  { code: 'M1', label: 'Marquee Set 1', shortLabel: 'Marquee I', description: 'Franchise cornerstones & global icons' },
  { code: 'M2', label: 'Marquee Set 2', shortLabel: 'Marquee II', description: 'Elite match-winners & captains' },
  { code: 'BA1', label: 'Capped Batters', shortLabel: 'Batters', description: 'Powerplay aggressors & anchors' },
  { code: 'WK1', label: 'Wicketkeepers', shortLabel: 'Keepers', description: 'Glovework & middle-order steel' },
  { code: 'AR1', label: 'All-Rounders', shortLabel: 'All-Rounders', description: 'Dual-threat game changers' },
  { code: 'FA1', label: 'Fast Bowlers', shortLabel: 'Pacers', description: 'Express pace & death specialists' },
  { code: 'SP1', label: 'Spinners', shortLabel: 'Spinners', description: 'Mystery turners & wicket-takers' },
  { code: 'UC1', label: 'Uncapped Stars', shortLabel: 'Uncapped', description: 'Breakout talents & high-upside gems' },
];

export const AUCTION_SET_LABELS: Record<AuctionSetCode, string> = Object.fromEntries(
  AUCTION_SETS.map((s) => [s.code, s.label]),
) as Record<AuctionSetCode, string>;

export const ROLE_LABELS: Record<PlayerRole, string> = {
  BAT: 'Batter',
  BOWL: 'Bowler',
  AR: 'All-Rounder',
  WK: 'Wicketkeeper',
};

export const ROLE_SHORT_LABELS: Record<PlayerRole, string> = {
  BAT: 'BAT',
  BOWL: 'BOWL',
  AR: 'AR',
  WK: 'WK',
};

export const BOT_PERSONALITIES: {
  value: BotPersonality;
  label: string;
  description: string;
}[] = [
  {
    value: 'AGGRESSIVE',
    label: 'Aggressive',
    description: 'Chases marquee superstars and sparks bidding wars',
  },
  {
    value: 'BALANCED',
    label: 'Balanced',
    description: 'Builds a well-rounded Playing XI within market value',
  },
  {
    value: 'VALUE_HUNTER',
    label: 'Value Hunter',
    description: 'Holds purse for steals and late-round bargains',
  },
  {
    value: 'YOUTH_FOCUSED',
    label: 'Youth Focused',
    description: 'Targets explosive young players and uncapped gems',
  },
];

export const BOT_OWNER_NAMES: Record<BotPersonality, string> = {
  AGGRESSIVE: 'AI · Titan Desk',
  BALANCED: 'AI · Tactician',
  VALUE_HUNTER: 'AI · Moneyball',
  YOUTH_FOCUSED: 'AI · Scout XI',
};

/**
 * Authentic IPL-style dynamic bid increment slabs (in Lakhs).
 */
export function getBidIncrementLakhs(currentBidLakhs: number): number {
  if (currentBidLakhs < 100) return 5; // Under ₹1 Cr -> +₹5 L
  if (currentBidLakhs < 200) return 10; // ₹1–1.95 Cr -> +₹10 L
  if (currentBidLakhs < 500) return 20; // ₹2–4.95 Cr -> +₹20 L
  if (currentBidLakhs < 1000) return 25; // ₹5–9.75 Cr -> +₹25 L
  return 50; // ₹10 Cr+ -> +₹50 L
}

export function getNextBidLakhs(
  currentBidLakhs: number,
  basePriceLakhs: number,
  hasBids: boolean,
): number {
  if (!hasBids) return basePriceLakhs;
  return currentBidLakhs + getBidIncrementLakhs(currentBidLakhs);
}

export function getJumpBidLakhs(
  currentBidLakhs: number,
  basePriceLakhs: number,
  hasBids: boolean,
): number {
  const next = getNextBidLakhs(currentBidLakhs, basePriceLakhs, hasBids);
  if (next < 200) return Math.max(next + 20, Math.ceil((next + 1) / 25) * 25);
  if (next < 500) return Math.ceil((next + 25) / 50) * 50;
  return Math.ceil((next + 50) / 100) * 100;
}

/**
 * Calculate maximum safe bid keeping enough purse reserved to fill remaining
 * mandatory minimum squad slots at MIN_BASE_PRICE_LAKHS each.
 */
export function calculateMaxSafeBidLakhs(
  purseLeftLakhs: number,
  currentSquadCount: number,
  minSquad: number,
  minSlotReserveLakhs = MIN_BASE_PRICE_LAKHS,
): number {
  const slotsNeededAfterThisBuy = Math.max(0, minSquad - currentSquadCount - 1);
  const reserve = slotsNeededAfterThisBuy * minSlotReserveLakhs;
  return Math.max(0, purseLeftLakhs - reserve);
}

/**
 * Format integer Lakhs into authentic Indian cricket auction notation.
 * Examples: 30 -> "₹30 L", 100 -> "₹1.00 Cr", 1250 -> "₹12.50 Cr", 75 -> "₹75 L"
 */
export function formatPrice(lakhs: number): string {
  const rounded = Math.round(lakhs);
  if (Math.abs(rounded) >= 100) {
    const crores = rounded / 100;
    const formatted = Number.isInteger(crores) ? crores.toFixed(0) : crores.toFixed(2).replace(/0$/, '');
    // Keep crisp 2 decimals for Cr values like ₹12.50 Cr, ₹1.00 Cr
    return `₹${crores.toFixed(2)} Cr`;
  }
  return `₹${rounded} L`;
}

export function formatPriceCompact(lakhs: number): string {
  const rounded = Math.round(lakhs);
  if (Math.abs(rounded) >= 100) {
    const crores = rounded / 100;
    const str = crores % 1 === 0 ? crores.toFixed(0) : crores.toFixed(2).replace(/0+$/, '').replace(/\.$/, '');
    return `₹${str}Cr`;
  }
  return `₹${rounded}L`;
}

/**
 * Country ISO-2 code -> regional indicator flag emoji
 */
export function countryFlag(countryCode: string): string {
  if (!countryCode || countryCode.length !== 2) return '🏏';
  const upper = countryCode.toUpperCase();
  const base = 0x1f1e6;
  return (
    String.fromCodePoint(base + upper.charCodeAt(0) - 65) +
    String.fromCodePoint(base + upper.charCodeAt(1) - 65)
  );
}

/**
 * Auto-selects the strongest legal Playing XI (max 4 overseas, preferring >=1 WK,
 * balanced batters/all-rounders/bowlers).
 */
export function selectBestPlayingXI(squad: SquadPlayerDTO[], maxOverseasInXI = 4): SquadPlayerDTO[] {
  if (squad.length <= 11) {
    // Enforce max overseas cap only if more than 11
    return [...squad].sort((a, b) => b.player.overallRating - a.player.overallRating);
  }

  const byRating = [...squad].sort((a, b) => b.player.overallRating - a.player.overallRating);
  const picked: SquadPlayerDTO[] = [];
  const usedIds = new Set<string>();
  let overseas = 0;

  const canPick = (sp: SquadPlayerDTO) => {
    if (usedIds.has(sp.player.id)) return false;
    if (sp.player.isOverseas && overseas >= maxOverseasInXI) return false;
    return true;
  };

  const pick = (sp: SquadPlayerDTO) => {
    picked.push(sp);
    usedIds.add(sp.player.id);
    if (sp.player.isOverseas) overseas += 1;
  };

  // Core role targets for a balanced XI
  const quotas: { role: PlayerRole; min: number }[] = [
    { role: 'WK', min: 1 },
    { role: 'BAT', min: 3 },
    { role: 'BOWL', min: 3 },
    { role: 'AR', min: 2 },
  ];

  for (const { role, min } of quotas) {
    const candidates = byRating.filter((sp) => sp.player.role === role);
    let count = picked.filter((sp) => sp.player.role === role).length;
    for (const c of candidates) {
      if (count >= min || picked.length >= 11) break;
      if (canPick(c)) {
        pick(c);
        count += 1;
      }
    }
  }

  // Fill remaining slots with best available respecting overseas limit
  for (const sp of byRating) {
    if (picked.length >= 11) break;
    if (canPick(sp)) {
      pick(sp);
    }
  }

  // If still short due to all remaining being overseas, backfill best remaining
  for (const sp of byRating) {
    if (picked.length >= 11) break;
    if (!usedIds.has(sp.player.id)) {
      pick(sp);
    }
  }

  const roleOrder: Record<PlayerRole, number> = { BAT: 0, WK: 1, AR: 2, BOWL: 3 };
  return picked.sort(
    (a, b) => roleOrder[a.player.role] - roleOrder[b.player.role] || b.player.overallRating - a.player.overallRating,
  );
}

/**
 * Evaluate a franchise's post-auction squad power score (0–100 scale-friendly).
 */
export function evaluateFranchise(
  franchise: FranchiseDTO,
  totalPurseLakhs: number,
  minSquad: number,
): Omit<FranchiseResultDTO, 'rank'> {
  const bestXI = selectBestPlayingXI(franchise.squad);
  const xiRating =
    bestXI.length > 0
      ? Number((bestXI.reduce((acc, s) => acc + s.player.overallRating, 0) / 11).toFixed(1))
      : 0;

  // Balance bonus (up to 15 pts)
  let balanceScore = 0;
  const rc = franchise.roleCounts;
  if (rc.WK >= 1) balanceScore += 3;
  if (rc.WK >= 2) balanceScore += 1;
  if (rc.BAT >= 3) balanceScore += 3;
  if (rc.AR >= 2) balanceScore += 3;
  if (rc.BOWL >= 3) balanceScore += 3;
  if (franchise.squadCount >= minSquad) balanceScore += 2;
  balanceScore = Math.min(15, balanceScore);

  // Efficiency score (reward high rating per crore spent, up to 10 pts)
  const purseSpentLakhs = totalPurseLakhs - franchise.purseLeftLakhs;
  const totalRating = bestXI.reduce((acc, s) => acc + s.player.overallRating, 0);
  const spendCr = Math.max(1, purseSpentLakhs / 100);
  const efficiencyRaw = totalRating / Math.max(25, spendCr);
  const efficiencyScore = Number(Math.min(10, Math.max(0, (efficiencyRaw - 4) * 0.9)).toFixed(1));

  // Weighted composite score
  const squadDepthBonus = Math.min(5, Math.max(0, franchise.squadCount - 11) * 0.7);
  const powerScore = Number(
    (xiRating * 0.75 + balanceScore * 1.15 + efficiencyScore * 0.55 + squadDepthBonus).toFixed(1),
  );

  // Captain suggestion: highest rated capped player in Best XI (preferring BAT/AR/WK)
  const captainPool = bestXI.filter((s) => s.player.isCapped);
  const captain =
    (captainPool.length > 0 ? captainPool : bestXI).sort(
      (a, b) => b.player.overallRating - a.player.overallRating,
    )[0] ?? null;

  return {
    franchise,
    powerScore,
    xiRating,
    balanceScore,
    efficiencyScore,
    purseSpentLakhs,
    bestXI,
    captain,
  };
}

/**
 * Expected market value heuristic (in Lakhs) based on overall rating.
 * Used by AI bidder and "Biggest Steal" post-auction award.
 */
export function estimatePlayerMarketValueLakhs(rating: number, isOverseas: boolean, role: PlayerRole): number {
  let base: number;
  if (rating >= 94) base = 1650;
  else if (rating >= 92) base = 1350;
  else if (rating >= 90) base = 1080;
  else if (rating >= 88) base = 850;
  else if (rating >= 86) base = 660;
  else if (rating >= 84) base = 480;
  else if (rating >= 82) base = 340;
  else if (rating >= 80) base = 240;
  else if (rating >= 77) base = 150;
  else if (rating >= 74) base = 95;
  else base = 55;

  if (role === 'AR') base *= 1.12;
  if (role === 'WK') base *= 1.05;
  if (isOverseas && rating >= 86) base *= 1.05;
  if (isOverseas && rating < 78) base *= 0.85;

  return Math.round(base / 5) * 5;
}
