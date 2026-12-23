export type PlayerRole = 'BAT' | 'BOWL' | 'AR' | 'WK';

export type AuctionSetCode =
  | 'M1'
  | 'M2'
  | 'BA1'
  | 'BA2'
  | 'WK1'
  | 'AR1'
  | 'AR2'
  | 'FA1'
  | 'FA2'
  | 'SP1'
  | 'UC1'
  | 'UC2';

export type RoomStatus =
  | 'LOBBY'
  | 'LIVE'
  | 'PAUSED'
  | 'RTM'
  | 'ROUND_COMPLETE'
  | 'COMPLETED';

export type LotStatus = 'UPCOMING' | 'ACTIVE' | 'SOLD' | 'UNSOLD';

export type BidType =
  | 'NORMAL'
  | 'JUMP'
  | 'RTM_INVOKE'
  | 'RTM_COUNTER'
  | 'RTM_MATCH';

export type PoolMode = 'QUICK' | 'STANDARD' | 'FULL';

export type BotPersonality =
  | 'AGGRESSIVE'
  | 'BALANCED'
  | 'VALUE_HUNTER'
  | 'YOUTH_FOCUSED';

export type BroadcastCall =
  | 'WAITING'
  | 'OPENING'
  | 'BIDDING'
  | 'GOING_ONCE'
  | 'GOING_TWICE'
  | 'SOLD'
  | 'UNSOLD'
  | 'RTM_DECISION'
  | 'RTM_COUNTER'
  | 'RTM_MATCH';

export interface FranchisePreset {
  code: string;
  name: string;
  shortName: string;
  city: string;
  primaryColor: string;
  secondaryColor: string;
  accentColor: string;
  tagline: string;
}

export interface PlayerDTO {
  id: string;
  name: string;
  country: string;
  countryCode: string;
  isOverseas: boolean;
  role: PlayerRole;
  auctionSet: AuctionSetCode;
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
}

export interface BidDTO {
  id: string;
  lotId: string;
  franchiseId: string;
  franchiseCode: string;
  franchiseShortName: string;
  amountLakhs: number;
  type: BidType;
  createdAt: string;
}

export interface AuctionLotDTO {
  id: string;
  playerId: string;
  player: PlayerDTO;
  orderIndex: number;
  round: number;
  status: LotStatus;
  currentBidLakhs: number;
  winningFranchiseId: string | null;
  winningFranchiseCode: string | null;
  winningFranchiseName: string | null;
  bidCount: number;
  soldViaRtm: boolean;
  soldAt: string | null;
  bids?: BidDTO[];
}

export interface FranchiseDTO {
  id: string;
  code: string;
  name: string;
  shortName: string;
  primaryColor: string;
  secondaryColor: string;
  ownerName: string;
  isBot: boolean;
  botPersonality: BotPersonality | null;
  isConnected: boolean;
  isReady: boolean;
  isHost: boolean;
  purseLeftLakhs: number;
  totalSpentLakhs: number;
  rtmCardsLeft: number;
  squadCount: number;
  overseasCount: number;
  roleCounts: Record<PlayerRole, number>;
  maxSafeBidLakhs: number;
  squad: SquadPlayerDTO[];
}

export interface SquadPlayerDTO {
  lotId: string;
  player: PlayerDTO;
  boughtForLakhs: number;
  soldViaRtm: boolean;
  round: number;
}

export interface ChatMessageDTO {
  id: string;
  senderName: string;
  franchiseCode: string | null;
  message: string;
  isSystem: boolean;
  createdAt: string;
}

export type RtmPhase = 'DECISION' | 'COUNTER' | 'MATCH';

export interface RtmStateDTO {
  phase: RtmPhase;
  lotId: string;
  playerName: string;
  originalWinnerFranchiseId: string;
  originalWinnerCode: string;
  rtmFranchiseId: string;
  rtmFranchiseCode: string;
  matchedAmountLakhs: number;
  currentAmountLakhs: number;
  endsAt: number; // epoch ms
}

export interface RoomSettings {
  purseLakhs: number;
  minSquad: number;
  maxSquad: number;
  maxOverseas: number;
  bidTimerSeconds: number;
  rtmEnabled: boolean;
  rtmCardsPerTeam: number;
  poolMode: PoolMode;
  maxFranchises: number;
  isPublic: boolean;
}

export interface RoomSummaryDTO {
  id: string;
  code: string;
  name: string;
  status: RoomStatus;
  franchiseCount: number;
  maxFranchises: number;
  poolMode: PoolMode;
  purseLakhs: number;
  rtmEnabled: boolean;
  totalLots: number;
  completedLots: number;
  createdAt: string;
}

export interface RoomStateDTO {
  id: string;
  code: string;
  name: string;
  status: RoomStatus;
  currentRound: number;
  settings: RoomSettings;
  franchises: FranchiseDTO[];
  currentLot: AuctionLotDTO | null;
  currentBids: BidDTO[];
  highestBidderId: string | null;
  highestBidderCode: string | null;
  nextBidLakhs: number;
  jumpBidLakhs: number;
  bidIncrementLakhs: number;
  timerEndsAt: number | null; // epoch ms
  timerPausedRemainingMs: number | null;
  broadcastCall: BroadcastCall;
  passedFranchiseIds: string[];
  rtmState: RtmStateDTO | null;
  lastOutcome: {
    lotId: string;
    playerName: string;
    status: 'SOLD' | 'UNSOLD';
    amountLakhs: number;
    franchiseCode: string | null;
    franchiseName: string | null;
    soldViaRtm: boolean;
    timestamp: number;
  } | null;
  lots: AuctionLotDTO[];
  stats: {
    totalLots: number;
    soldCount: number;
    unsoldCount: number;
    upcomingCount: number;
    currentSet: AuctionSetCode | null;
  };
  chat: ChatMessageDTO[];
  serverTime: number;
}

export interface CreateRoomPayload {
  name: string;
  hostName: string;
  franchiseCode: string;
  settings: Partial<RoomSettings>;
  autoFillBots?: boolean;
  botCount?: number;
}

export interface JoinRoomPayload {
  roomCode: string;
  ownerName: string;
  franchiseCode: string;
  sessionToken?: string;
}

export interface AuthResponseDTO {
  room: RoomStateDTO;
  franchiseId: string;
  franchiseCode: string;
  sessionToken: string;
  isHost: boolean;
}

export interface FranchiseResultDTO {
  rank: number;
  franchise: FranchiseDTO;
  powerScore: number;
  xiRating: number;
  balanceScore: number;
  efficiencyScore: number;
  purseSpentLakhs: number;
  bestXI: SquadPlayerDTO[];
  captain: SquadPlayerDTO | null;
}

export interface RoomResultsDTO {
  roomCode: string;
  roomName: string;
  rankings: FranchiseResultDTO[];
  awards: {
    mostExpensive: {
      player: PlayerDTO;
      franchiseCode: string;
      franchiseName: string;
      amountLakhs: number;
    } | null;
    biggestSteal: {
      player: PlayerDTO;
      franchiseCode: string;
      franchiseName: string;
      amountLakhs: number;
      valueRatio: number;
    } | null;
    longestWar: {
      player: PlayerDTO;
      franchiseCode: string;
      franchiseName: string;
      amountLakhs: number;
      bidCount: number;
    } | null;
    mostActiveBidder: {
      franchiseCode: string;
      franchiseName: string;
      totalBids: number;
    } | null;
  };
  unsoldPlayers: AuctionLotDTO[];
  totalSpentLakhs: number;
  totalSold: number;
  totalUnsold: number;
}

export interface SocketAck<T = unknown> {
  ok: boolean;
  error?: string;
  data?: T;
}
