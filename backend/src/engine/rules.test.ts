import test from 'node:test';
import assert from 'node:assert/strict';
import {
  calculateMaxSafeBidLakhs,
  formatPrice,
  getBidIncrementLakhs,
  getNextBidLakhs,
  selectBestPlayingXI,
  evaluateFranchise,
} from '../../../shared/constants';
import { decideBotBid } from './AIBidder';
import type { FranchiseDTO, PlayerDTO, RoomSettings, SquadPlayerDTO } from '../../../shared/types';

function makePlayer(overrides: Partial<PlayerDTO>): PlayerDTO {
  return {
    id: overrides.id ?? Math.random().toString(36).slice(2),
    name: overrides.name ?? 'Test Player',
    country: overrides.isOverseas ? 'Australia' : 'India',
    countryCode: overrides.isOverseas ? 'AU' : 'IN',
    isOverseas: overrides.isOverseas ?? false,
    role: overrides.role ?? 'BAT',
    auctionSet: overrides.auctionSet ?? 'M1',
    battingStyle: 'Right-hand bat',
    bowlingStyle: '—',
    basePriceLakhs: overrides.basePriceLakhs ?? 200,
    overallRating: overrides.overallRating ?? 88,
    age: overrides.age ?? 27,
    isCapped: overrides.isCapped ?? true,
    matches: 50,
    runs: 1500,
    strikeRate: 140,
    average: 35,
    wickets: 0,
    economy: 0,
    bestBowling: null,
    highlight: null,
    previousFranchiseCode: null,
  };
}

test('IPL bid increment slabs', () => {
  assert.equal(getBidIncrementLakhs(30), 5);
  assert.equal(getBidIncrementLakhs(95), 5);
  assert.equal(getBidIncrementLakhs(100), 10);
  assert.equal(getBidIncrementLakhs(190), 10);
  assert.equal(getBidIncrementLakhs(200), 20);
  assert.equal(getBidIncrementLakhs(480), 20);
  assert.equal(getBidIncrementLakhs(500), 25);
  assert.equal(getBidIncrementLakhs(975), 25);
  assert.equal(getBidIncrementLakhs(1000), 50);
  assert.equal(getNextBidLakhs(0, 200, false), 200);
  assert.equal(getNextBidLakhs(200, 200, true), 220);
  assert.equal(getNextBidLakhs(1050, 200, true), 1100);
});

test('max safe bid reserves mandatory squad slots', () => {
  // Purse ₹1000 L, 0 players, minSquad 11 -> must reserve 10 * 30 = 300 L
  assert.equal(calculateMaxSafeBidLakhs(1000, 0, 11, 30), 700);
  // Already met minSquad -> full purse available
  assert.equal(calculateMaxSafeBidLakhs(1000, 11, 11, 30), 1000);
  // Nearly broke -> never negative
  assert.equal(calculateMaxSafeBidLakhs(100, 0, 11, 30), 0);
});

test('Indian currency formatting', () => {
  assert.equal(formatPrice(30), '₹30 L');
  assert.equal(formatPrice(75), '₹75 L');
  assert.equal(formatPrice(100), '₹1.00 Cr');
  assert.equal(formatPrice(1250), '₹12.50 Cr');
});

test('selectBestPlayingXI enforces max 4 overseas players', () => {
  const squad: SquadPlayerDTO[] = [
    ...Array.from({ length: 6 }, (_, i) => ({
      lotId: `os-${i}`,
      player: makePlayer({ id: `os-${i}`, name: `OS ${i}`, isOverseas: true, role: i === 0 ? 'WK' : i < 3 ? 'BAT' : 'BOWL', overallRating: 95 - i }),
      boughtForLakhs: 500,
      soldViaRtm: false,
      round: 1,
    })),
    ...Array.from({ length: 9 }, (_, i) => ({
      lotId: `in-${i}`,
      player: makePlayer({ id: `in-${i}`, name: `IN ${i}`, isOverseas: false, role: i === 0 ? 'WK' : i < 4 ? 'BAT' : i < 6 ? 'AR' : 'BOWL', overallRating: 84 - i }),
      boughtForLakhs: 200,
      soldViaRtm: false,
      round: 1,
    })),
  ];

  const xi = selectBestPlayingXI(squad, 4);
  assert.equal(xi.length, 11);
  assert.ok(xi.filter((s) => s.player.isOverseas).length <= 4);
  assert.ok(xi.some((s) => s.player.role === 'WK'));
});

test('AI bidder bids on high-rated superstar within purse and respects highest bidder', () => {
  const settings: RoomSettings = {
    purseLakhs: 10000,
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
  const bot: FranchiseDTO = {
    id: 'bot1',
    code: 'MUM',
    name: 'Mumbai Mavericks',
    shortName: 'MUM',
    primaryColor: '#0B63CE',
    secondaryColor: '#F59E0B',
    ownerName: 'AI',
    isBot: true,
    botPersonality: 'AGGRESSIVE',
    isConnected: true,
    isReady: true,
    isHost: false,
    purseLeftLakhs: 10000,
    totalSpentLakhs: 0,
    rtmCardsLeft: 1,
    squadCount: 0,
    overseasCount: 0,
    roleCounts: { BAT: 0, BOWL: 0, AR: 0, WK: 0 },
    maxSafeBidLakhs: 9700,
    squad: [],
  };
  const star = makePlayer({ overallRating: 95, role: 'AR', basePriceLakhs: 200 });

  const openDecision = decideBotBid({
    franchise: bot,
    player: star,
    settings,
    currentBidLakhs: 0,
    hasBids: false,
    isHighestBidder: false,
    lotsRemaining: 28,
    totalLots: 28,
    lotSeed: 1,
  });
  assert.equal(openDecision.shouldBid, true);

  const selfDecision = decideBotBid({
    franchise: bot,
    player: star,
    settings,
    currentBidLakhs: 200,
    hasBids: true,
    isHighestBidder: true,
    lotsRemaining: 28,
    totalLots: 28,
    lotSeed: 1,
  });
  assert.equal(selfDecision.shouldBid, false);
});

test('evaluateFranchise produces valid powerScore and captain', () => {
  const f: FranchiseDTO = {
    id: 'f1',
    code: 'CHE',
    name: 'Chennai Monarchs',
    shortName: 'CHE',
    primaryColor: '#EAB308',
    secondaryColor: '#1E3A8A',
    ownerName: 'Tester',
    isBot: false,
    botPersonality: null,
    isConnected: true,
    isReady: true,
    isHost: true,
    purseLeftLakhs: 3000,
    totalSpentLakhs: 7000,
    rtmCardsLeft: 1,
    squadCount: 11,
    overseasCount: 3,
    roleCounts: { WK: 1, BAT: 4, AR: 2, BOWL: 4 },
    maxSafeBidLakhs: 3000,
    squad: Array.from({ length: 11 }, (_, i) => ({
      lotId: `l-${i}`,
      player: makePlayer({
        id: `p-${i}`,
        name: `P${i}`,
        role: i === 0 ? 'WK' : i < 5 ? 'BAT' : i < 7 ? 'AR' : 'BOWL',
        overallRating: 88,
      }),
      boughtForLakhs: 600,
      soldViaRtm: false,
      round: 1,
    })),
  };
  const result = evaluateFranchise(f, 10000, 11);
  assert.ok(result.powerScore > 60);
  assert.equal(result.xiRating, 88);
  assert.ok(result.captain !== null);
});
