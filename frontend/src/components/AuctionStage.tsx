import { useEffect, useState } from 'react';
import {
  CheckCircle2,
  Flag,
  Gavel,
  Pause,
  Play,
  ShieldAlert,
  SkipForward,
  Trophy,
  Zap,
} from 'lucide-react';
import {
  AUCTION_SET_LABELS,
  ROLE_LABELS,
  countryFlag,
  formatPrice,
  formatPriceCompact,
  getBidIncrementLakhs,
} from '@shared/constants';
import type { FranchiseDTO, RoomStateDTO } from '@shared/types';
import { PlayerAvatar } from './PlayerAvatar';
import { FranchiseCrest } from './FranchiseCrest';

interface AuctionStageProps {
  room: RoomStateDTO;
  myFranchise: FranchiseDTO | null;
  isHost: boolean;
  clockOffsetMs: number;
  onBid: (jump?: boolean) => void;
  onPass: () => void;
  onRtmAction: (action: 'INVOKE' | 'PASS' | 'COUNTER' | 'MATCH' | 'FOLD', counterAmountLakhs?: number) => void;
  onPauseToggle: () => void;
  onForceHammer: () => void;
  onStartAccelerated: () => void;
  onCompleteAuction: () => void;
}

export function AuctionStage({
  room,
  myFranchise,
  isHost,
  clockOffsetMs,
  onBid,
  onPass,
  onRtmAction,
  onPauseToggle,
  onForceHammer,
  onStartAccelerated,
  onCompleteAuction,
}: AuctionStageProps) {
  const [now, setNow] = useState(() => Date.now() + clockOffsetMs);

  useEffect(() => {
    const id = window.setInterval(() => {
      setNow(Date.now() + clockOffsetMs);
    }, 80);
    return () => window.clearInterval(id);
  }, [clockOffsetMs]);

  const currentLot = room.currentLot;
  const player = currentLot?.player;
  const highestFranchise = room.highestBidderId
    ? room.franchises.find((f) => f.id === room.highestBidderId) ?? null
    : null;

  // Timer computation
  const totalTimerMs =
    (room.currentRound > 1 ? Math.min(room.settings.bidTimerSeconds, 10) : room.settings.bidTimerSeconds) * 1000;
  const rawRemainingMs =
    room.status === 'PAUSED' && room.timerPausedRemainingMs !== null
      ? room.timerPausedRemainingMs
      : room.status === 'RTM' && room.rtmState
        ? Math.max(0, room.rtmState.endsAt - now)
        : room.timerEndsAt
          ? Math.max(0, room.timerEndsAt - now)
          : 0;
  const secondsLeft = Math.ceil(rawRemainingMs / 1000);
  const timerPct =
    room.status === 'RTM'
      ? Math.min(100, (rawRemainingMs / 10000) * 100)
      : Math.min(100, (rawRemainingMs / Math.max(1000, totalTimerMs)) * 100);
  const isUrgent = room.status === 'LIVE' && rawRemainingMs > 0 && rawRemainingMs <= 5000;

  // Eligibility checks for my bid button
  const isHighest = myFranchise?.id === room.highestBidderId;
  const hasPassed = myFranchise ? room.passedFranchiseIds.includes(myFranchise.id) : false;
  const squadFull = myFranchise ? myFranchise.squadCount >= room.settings.maxSquad : true;
  const overseasFull =
    myFranchise && player?.isOverseas ? myFranchise.overseasCount >= room.settings.maxOverseas : false;
  const canAffordNext = myFranchise ? myFranchise.maxSafeBidLakhs >= room.nextBidLakhs : false;
  const canAffordJump = myFranchise ? myFranchise.maxSafeBidLakhs >= room.jumpBidLakhs : false;
  const canBid =
    room.status === 'LIVE' &&
    Boolean(currentLot) &&
    currentLot?.status === 'ACTIVE' &&
    Boolean(myFranchise) &&
    !isHighest &&
    !squadFull &&
    !overseasFull &&
    canAffordNext;

  let disabledReason = '';
  if (room.status === 'PAUSED') disabledReason = 'Auction is paused';
  else if (isHighest) disabledReason = 'You hold the highest bid';
  else if (squadFull) disabledReason = 'Your squad is full';
  else if (overseasFull) disabledReason = `Overseas limit (${room.settings.maxOverseas}) reached`;
  else if (!canAffordNext)
    disabledReason = `Insufficient purse (max safe: ${formatPrice(myFranchise?.maxSafeBidLakhs ?? 0)})`;

  // Keyboard shortcut: Space to place normal bid
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.code !== 'Space') return;
      const target = e.target as HTMLElement | null;
      if (
        target &&
        (target.tagName === 'INPUT' || target.tagName === 'TEXTAREA' || target.isContentEditable)
      ) {
        return;
      }
      if (canBid) {
        e.preventDefault();
        onBid(false);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [canBid, onBid]);

  // Round complete interstitial screen
  if (room.status === 'ROUND_COMPLETE') {
    const unsoldCount = room.stats.unsoldCount;
    return (
      <section className="surface-hero flex flex-col items-center justify-center rounded-2xl p-8 text-center min-h-[500px]">
        <div className="flex h-16 w-16 items-center justify-center rounded-2xl bg-gold-500/15 border border-gold-500/30 text-gold-400 mb-5">
          <Trophy className="h-8 w-8" />
        </div>
        <h2 className="font-broadcast text-5xl font-extrabold uppercase tracking-wide text-white">
          Round {room.currentRound} Complete
        </h2>
        <p className="mt-2 max-w-md text-sm text-slate-400">
          {room.stats.soldCount} players sold across {room.franchises.length} franchises.{' '}
          {unsoldCount} player{unsoldCount === 1 ? '' : 's'} went unsold and can return for an
          accelerated round.
        </p>

        {isHost ? (
          <div className="mt-7 flex flex-wrap items-center justify-center gap-3">
            {unsoldCount > 0 && (
              <button
                id="start-accelerated-btn"
                onClick={onStartAccelerated}
                className="btn-gold flex items-center gap-2 rounded-xl px-6 py-3 text-sm uppercase tracking-wider"
              >
                <Zap className="h-4 w-4" />
                Start Accelerated Round ({unsoldCount})
              </button>
            )}
            <button
              id="finish-auction-btn"
              onClick={onCompleteAuction}
              className="flex items-center gap-2 rounded-xl border border-white/15 bg-white/[0.06] px-6 py-3 text-sm font-bold text-white transition hover:bg-white/[0.12]"
            >
              <Flag className="h-4 w-4 text-turf-400" />
              Finish &amp; View Results
            </button>
          </div>
        ) : (
          <p className="mt-6 rounded-lg border border-white/10 bg-white/[0.03] px-4 py-2 text-xs font-medium text-slate-300">
            Waiting for host to launch Accelerated Round or finalize the auction...
          </p>
        )}
      </section>
    );
  }

  if (!currentLot || !player) {
    return (
      <section className="surface-hero flex flex-col items-center justify-center rounded-2xl p-8 text-center min-h-[480px]">
        <Gavel className="h-10 w-10 text-gold-400/70 mb-3 animate-pulse" />
        <h2 className="font-broadcast text-3xl font-bold uppercase tracking-wide text-white">
          Preparing Next Lot...
        </h2>
      </section>
    );
  }

  const rtm = room.rtmState;
  const isMyRtmDecision =
    room.status === 'RTM' &&
    rtm &&
    ((rtm.phase === 'DECISION' && rtm.rtmFranchiseId === myFranchise?.id) ||
      (rtm.phase === 'COUNTER' && rtm.originalWinnerFranchiseId === myFranchise?.id) ||
      (rtm.phase === 'MATCH' && rtm.rtmFranchiseId === myFranchise?.id));

  const minCounterAmount = rtm
    ? rtm.matchedAmountLakhs + getBidIncrementLakhs(rtm.matchedAmountLakhs)
    : 0;
  const canCounter =
    rtm && myFranchise ? myFranchise.maxSafeBidLakhs >= minCounterAmount : false;

  const progressLots = room.stats.soldCount + room.stats.unsoldCount + (currentLot ? 1 : 0);

  return (
    <section className="surface-hero relative flex flex-col justify-between rounded-2xl overflow-hidden min-h-[540px] lg:h-[calc(100vh-5.25rem)]">
      {/* Top Progress Strip */}
      <div className="relative flex flex-wrap items-center justify-between gap-2 border-b border-white/[0.07] bg-stadium-950/60 px-4 sm:px-5 py-2.5">
        <div className="flex items-center gap-2.5 text-xs">
          <span className="rounded-md bg-gold-500/15 border border-gold-500/30 px-2 py-0.5 font-broadcast text-sm font-bold tracking-wider text-gold-300">
            {AUCTION_SET_LABELS[player.auctionSet]}
          </span>
          <span className="text-slate-400 tabular-nums font-medium">
            Lot <strong className="text-white">{progressLots}</strong> / {room.stats.totalLots}
          </span>
          {(() => {
            const rtmHolder =
              room.settings.rtmEnabled && player.previousFranchiseCode
                ? room.franchises.find(
                    (f) => f.code === player.previousFranchiseCode && f.rtmCardsLeft > 0,
                  )
                : null;
            return rtmHolder ? (
              <span className="hidden sm:inline-flex items-center gap-1 rounded-md border border-white/10 bg-white/[0.04] px-2 py-0.5 text-[11px] font-semibold text-slate-300">
                RTM Eligible: <strong className="text-gold-300">{rtmHolder.code}</strong>
              </span>
            ) : null;
          })()}
        </div>

        {/* Host Controls */}
        {isHost && (
          <div className="flex items-center gap-1.5">
            <button
              id="host-pause-btn"
              onClick={onPauseToggle}
              className="flex items-center gap-1 rounded-lg border border-white/10 bg-white/[0.04] px-2.5 py-1 text-[11px] font-semibold text-slate-200 transition hover:bg-white/[0.1]"
            >
              {room.status === 'PAUSED' ? (
                <>
                  <Play className="h-3 w-3 text-turf-400" /> Resume
                </>
              ) : (
                <>
                  <Pause className="h-3 w-3 text-gold-400" /> Pause
                </>
              )}
            </button>
            <button
              id="host-hammer-btn"
              onClick={onForceHammer}
              className="flex items-center gap-1 rounded-lg border border-white/10 bg-white/[0.04] px-2.5 py-1 text-[11px] font-semibold text-slate-200 transition hover:bg-white/[0.1]"
              title="Close bidding immediately"
            >
              <SkipForward className="h-3 w-3 text-slate-300" /> Hammer
            </button>
            <button
              id="host-end-btn"
              onClick={onCompleteAuction}
              className="hidden sm:flex items-center gap-1 rounded-lg border border-red-500/25 bg-red-500/10 px-2.5 py-1 text-[11px] font-semibold text-red-300 transition hover:bg-red-500/20"
            >
              End
            </button>
          </div>
        )}
      </div>

      {/* Countdown Progress Bar */}
      <div className="h-1.5 w-full bg-stadium-950 overflow-hidden">
        <div
          className={`h-full transition-[width] duration-100 ease-linear ${
            room.status === 'RTM'
              ? 'bg-sky-400'
              : room.broadcastCall === 'SOLD'
                ? 'bg-turf-400'
                : room.broadcastCall === 'UNSOLD'
                  ? 'bg-red-500'
                  : isUrgent
                    ? 'bg-red-500'
                    : 'bg-gold-400'
          }`}
          style={{
            width: `${
              room.broadcastCall === 'SOLD' || room.broadcastCall === 'UNSOLD' ? 100 : timerPct
            }%`,
          }}
        />
      </div>

      {/* Center Broadcast Spotlight */}
      <div className="relative flex flex-1 flex-col items-center px-4 sm:px-6 py-4 overflow-y-auto">
        {/* Dramatic SOLD / UNSOLD Stamp Overlay */}
        {(room.broadcastCall === 'SOLD' || room.broadcastCall === 'UNSOLD') && (
          <div className="pointer-events-none absolute inset-0 z-20 flex items-center justify-center bg-stadium-950/45 backdrop-blur-[2px]">
            <div
              className={`animate-hammer-stamp rounded-2xl border-[4px] px-8 py-4 text-center shadow-2xl ${
                room.broadcastCall === 'SOLD'
                  ? 'border-turf-400 bg-stadium-950/95 text-turf-400'
                  : 'border-red-500 bg-stadium-950/95 text-red-400'
              }`}
            >
              <div className="font-broadcast text-6xl sm:text-7xl font-extrabold uppercase tracking-[0.12em] leading-none">
                {room.broadcastCall === 'SOLD' ? 'SOLD!' : 'UNSOLD'}
              </div>
              {room.broadcastCall === 'SOLD' && room.lastOutcome?.franchiseCode && (
                <div className="mt-2 flex items-center justify-center gap-2 text-sm sm:text-base font-bold text-white">
                  <FranchiseCrest code={room.lastOutcome.franchiseCode} size="xs" />
                  <span>{room.lastOutcome.franchiseName}</span>
                  <span className="text-gold-400 tabular-nums whitespace-nowrap">
                    {formatPrice(room.lastOutcome.amountLakhs)}
                  </span>
                  {room.lastOutcome.soldViaRtm && (
                    <span className="rounded bg-gold-500/20 px-1.5 py-0.5 text-[10px] font-extrabold text-gold-300">
                      RTM
                    </span>
                  )}
                </div>
              )}
            </div>
          </div>
        )}

        {/* PAUSED Overlay */}
        {room.status === 'PAUSED' && (
          <div className="pointer-events-none absolute inset-0 z-20 flex items-center justify-center bg-stadium-950/65 backdrop-blur-[3px]">
            <div className="rounded-2xl border border-gold-500/40 bg-stadium-900/95 px-8 py-5 text-center shadow-2xl">
              <Pause className="mx-auto h-8 w-8 text-gold-400 mb-2" />
              <div className="font-broadcast text-4xl font-extrabold uppercase tracking-wider text-white">
                Auction Paused
              </div>
              <p className="text-xs text-slate-400 mt-1">
                Timer frozen at {secondsLeft}s
              </p>
            </div>
          </div>
        )}

        <div className="my-auto flex w-full max-w-3xl flex-col gap-4">
          {/* Main Player Card Layout */}
          <div className="flex w-full flex-col sm:flex-row items-center sm:items-stretch gap-4 sm:gap-6">
            <PlayerAvatar player={player} size="lg" />

            <div className="flex flex-1 flex-col justify-between text-center sm:text-left min-w-0">
              <div>
                <div className="flex flex-wrap items-center justify-center sm:justify-start gap-2 mb-1">
                  <span className="text-xs font-bold uppercase tracking-widest text-gold-400">
                    {ROLE_LABELS[player.role]}
                  </span>
                  <span className="text-slate-600">•</span>
                  <span className="text-xs font-medium text-slate-300">
                    {countryFlag(player.countryCode)} {player.country}
                  </span>
                  <span className="text-slate-600">•</span>
                  <span className="text-xs text-slate-400">Age {player.age}</span>
                  {!player.isCapped && (
                    <span className="rounded bg-turf-500/15 px-1.5 py-0.5 text-[10px] font-bold uppercase text-turf-300">
                      Uncapped
                    </span>
                  )}
                </div>

                <h1 className="font-broadcast text-4xl sm:text-5xl font-extrabold uppercase tracking-wide text-white leading-[0.95] break-words">
                  {player.name}
                </h1>

                <p className="mt-1.5 text-xs text-slate-400">
                  {player.battingStyle}
                  {player.bowlingStyle && player.bowlingStyle !== '—'
                    ? ` · ${player.bowlingStyle}`
                    : ''}
                </p>

                {player.highlight && (
                  <p className="mt-1.5 inline-block rounded-lg border border-white/[0.08] bg-white/[0.03] px-2.5 py-1 text-[11px] text-slate-200">
                    {player.highlight}
                  </p>
                )}
              </div>

              {/* Career Stat Strip */}
              <div className="mt-3 grid grid-cols-3 sm:grid-cols-6 gap-1.5">
                <StatTile label="MAT" value={String(player.matches)} />
                <StatTile label="RUNS" value={player.runs.toLocaleString()} />
                <StatTile label="SR" value={player.strikeRate ? player.strikeRate.toFixed(1) : '—'} />
                <StatTile label="AVG" value={player.average ? player.average.toFixed(1) : '—'} />
                <StatTile label="WKTS" value={String(player.wickets)} />
                <StatTile label="ECON" value={player.economy ? player.economy.toFixed(1) : '—'} />
              </div>
            </div>
          </div>

          {/* Live Bid Readout Bar */}
          <div className="grid w-full grid-cols-1 sm:grid-cols-[1.25fr_1fr_0.85fr] items-center gap-3 rounded-2xl border border-white/[0.09] bg-stadium-950/70 px-4 py-3.5 sm:px-5">
            {/* Left: Current Bid */}
            <div className="text-center sm:text-left min-w-0">
              <div className="text-[10px] font-bold uppercase tracking-widest text-slate-400">
                {room.highestBidderId ? 'Current Highest Bid' : 'Opening Base Price'}
              </div>
              <div
                key={`${currentLot.id}-${currentLot.currentBidLakhs}`}
                className="animate-bid-pop whitespace-nowrap font-broadcast text-4xl xl:text-5xl font-extrabold leading-none text-gold-400 tabular-nums mt-1"
              >
                {formatPrice(currentLot.currentBidLakhs)}
              </div>
              <div className="mt-1 text-[11px] text-slate-400 tabular-nums whitespace-nowrap">
                Base {formatPriceCompact(player.basePriceLakhs)} · {currentLot.bidCount} bid
                {currentLot.bidCount === 1 ? '' : 's'}
              </div>
            </div>

            {/* Center: Leading Franchise */}
            <div className="flex flex-col items-center justify-center border-y sm:border-y-0 sm:border-x border-white/[0.08] py-2.5 sm:py-1 px-2">
              {highestFranchise ? (
                <>
                  <div className="flex items-center gap-2">
                    <FranchiseCrest code={highestFranchise.code} size="md" />
                    <div className="text-left min-w-0">
                      <div className="font-broadcast text-2xl font-extrabold leading-none text-white">
                        {highestFranchise.code}
                      </div>
                      <div className="text-[11px] text-slate-400 truncate max-w-[120px]">
                        {highestFranchise.name}
                      </div>
                    </div>
                  </div>
                  {isHighest && (
                    <span className="mt-1 inline-flex items-center gap-1 text-[10px] font-bold uppercase tracking-wider text-turf-400">
                      <CheckCircle2 className="h-3 w-3" /> You are leading
                    </span>
                  )}
                </>
              ) : (
                <div className="text-center">
                  <div className="font-broadcast text-2xl font-bold uppercase text-slate-500">
                    No Bids Yet
                  </div>
                  <div className="text-[11px] text-slate-500">Open the floor at base price</div>
                </div>
              )}
            </div>

            {/* Right: Live Timer & Broadcast Call */}
            <div className="flex flex-col items-center sm:items-end">
              <div
                className={`font-broadcast text-4xl xl:text-5xl font-extrabold leading-none tabular-nums whitespace-nowrap ${
                  room.status === 'RTM'
                    ? 'text-sky-400'
                    : isUrgent
                      ? 'text-red-400 animate-pulse'
                      : 'text-white'
                }`}
              >
                {secondsLeft}s
              </div>
              <div
                className={`mt-1.5 whitespace-nowrap rounded-md px-2 py-0.5 text-[10px] font-extrabold uppercase tracking-widest ${
                  room.status === 'RTM'
                    ? 'bg-sky-500/20 text-sky-300'
                    : room.broadcastCall === 'GOING_TWICE'
                      ? 'bg-red-500/20 text-red-300'
                      : room.broadcastCall === 'GOING_ONCE'
                        ? 'bg-gold-500/20 text-gold-300'
                        : 'bg-white/[0.06] text-slate-300'
                }`}
              >
                {room.broadcastCall === 'GOING_ONCE'
                  ? 'Going Once...'
                  : room.broadcastCall === 'GOING_TWICE'
                    ? 'Going Twice!'
                    : room.broadcastCall === 'OPENING'
                      ? 'Opening Bid'
                      : room.broadcastCall === 'BIDDING'
                        ? 'Live Bidding'
                        : room.broadcastCall.replace('_', ' ')}
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Bottom Action Desk: Either RTM Duel Panel OR Bid Controls */}
      <div className="border-t border-white/[0.08] bg-stadium-950/85 px-4 sm:px-6 py-4">
        {room.status === 'RTM' && rtm ? (
          <div className="mx-auto flex max-w-3xl flex-col sm:flex-row items-center justify-between gap-4 rounded-xl border border-sky-500/35 bg-sky-950/35 p-4">
            <div className="flex items-center gap-3 text-center sm:text-left">
              <ShieldAlert className="h-7 w-7 shrink-0 text-sky-400" />
              <div>
                <div className="font-broadcast text-xl font-bold uppercase tracking-wider text-sky-300">
                  {rtm.phase === 'DECISION'
                    ? `RTM Window — ${rtm.rtmFranchiseCode}`
                    : rtm.phase === 'COUNTER'
                      ? `Final Counter-Raise — ${rtm.originalWinnerCode}`
                      : `Final Match Decision — ${rtm.rtmFranchiseCode}`}
                </div>
                <p className="text-xs text-slate-300">
                  {rtm.phase === 'DECISION'
                    ? `${rtm.rtmFranchiseCode} can match ${rtm.originalWinnerCode}'s bid of ${formatPrice(rtm.matchedAmountLakhs)}.`
                    : rtm.phase === 'COUNTER'
                      ? `${rtm.rtmFranchiseCode} invoked RTM! ${rtm.originalWinnerCode} gets one final raise (min ${formatPrice(minCounterAmount)}).`
                      : `${rtm.originalWinnerCode} countered to ${formatPrice(rtm.currentAmountLakhs)}. Match to retain ${rtm.playerName}?`}
                </p>
              </div>
            </div>

            {isMyRtmDecision ? (
              <div className="flex items-center gap-2 shrink-0">
                {rtm.phase === 'DECISION' && (
                  <>
                    <button
                      onClick={() => onRtmAction('INVOKE')}
                      className="btn-gold rounded-xl px-4 py-2.5 text-xs uppercase tracking-wider"
                    >
                      Play RTM ({formatPriceCompact(rtm.matchedAmountLakhs)})
                    </button>
                    <button
                      onClick={() => onRtmAction('PASS')}
                      className="rounded-xl border border-white/15 bg-white/[0.06] px-4 py-2.5 text-xs font-bold text-slate-200 hover:bg-white/[0.12]"
                    >
                      Pass
                    </button>
                  </>
                )}
                {rtm.phase === 'COUNTER' && (
                  <>
                    <button
                      disabled={!canCounter}
                      onClick={() => onRtmAction('COUNTER', minCounterAmount)}
                      className="btn-gold rounded-xl px-4 py-2.5 text-xs uppercase tracking-wider"
                    >
                      Raise to {formatPriceCompact(minCounterAmount)}
                    </button>
                    <button
                      onClick={() => onRtmAction('PASS')}
                      className="rounded-xl border border-white/15 bg-white/[0.06] px-4 py-2.5 text-xs font-bold text-slate-200 hover:bg-white/[0.12]"
                    >
                      Keep Bid
                    </button>
                  </>
                )}
                {rtm.phase === 'MATCH' && (
                  <>
                    <button
                      onClick={() => onRtmAction('MATCH')}
                      className="btn-gold rounded-xl px-4 py-2.5 text-xs uppercase tracking-wider"
                    >
                      Match {formatPriceCompact(rtm.currentAmountLakhs)}
                    </button>
                    <button
                      onClick={() => onRtmAction('FOLD')}
                      className="rounded-xl border border-white/15 bg-white/[0.06] px-4 py-2.5 text-xs font-bold text-slate-200 hover:bg-white/[0.12]"
                    >
                      Fold
                    </button>
                  </>
                )}
              </div>
            ) : (
              <span className="text-xs font-semibold text-sky-300 tabular-nums">
                Deciding ({secondsLeft}s)...
              </span>
            )}
          </div>
        ) : (
          <div className="mx-auto flex max-w-3xl flex-col gap-2.5">
            <div className="flex flex-col sm:flex-row items-stretch gap-2.5">
              {/* Primary BID Button */}
              <button
                id="place-bid-btn"
                disabled={!canBid}
                onClick={() => onBid(false)}
                className="btn-gold flex flex-1 items-center justify-center gap-3 rounded-xl px-6 py-3.5 text-base font-extrabold uppercase tracking-wider"
              >
                <Gavel className="h-5 w-5" />
                <span>
                  {room.highestBidderId ? 'Bid' : 'Open Bid'} {formatPrice(room.nextBidLakhs)}
                </span>
                <span className="hidden md:inline rounded bg-black/20 px-1.5 py-0.5 text-[10px] font-bold tracking-normal">
                  SPACE
                </span>
              </button>

              {/* Jump Bid Button */}
              <button
                id="jump-bid-btn"
                disabled={!canBid || !canAffordJump}
                onClick={() => onBid(true)}
                className="flex items-center justify-center gap-2 rounded-xl border border-gold-500/40 bg-gold-500/10 px-5 py-3.5 text-sm font-bold text-gold-300 transition hover:bg-gold-500/20 disabled:opacity-35 disabled:cursor-not-allowed tabular-nums"
              >
                <Zap className="h-4 w-4" />
                Jump {formatPriceCompact(room.jumpBidLakhs)}
              </button>

              {/* Pass Button */}
              <button
                id="pass-lot-btn"
                disabled={room.status !== 'LIVE' || isHighest || hasPassed}
                onClick={onPass}
                className="flex items-center justify-center rounded-xl border border-white/15 bg-white/[0.04] px-5 py-3.5 text-sm font-semibold text-slate-300 transition hover:bg-white/[0.1] disabled:opacity-35 disabled:cursor-not-allowed"
              >
                {hasPassed ? 'Passed' : 'Pass'}
              </button>
            </div>

            {/* Subtle Purse & Status Hint */}
            <div className="flex flex-wrap items-center justify-between gap-2 text-[11px] text-slate-400">
              <div className="flex items-center gap-3 tabular-nums">
                {myFranchise && (
                  <>
                    <span>
                      Purse: <strong className="text-white">{formatPrice(myFranchise.purseLeftLakhs)}</strong>
                    </span>
                    <span>
                      Max Safe Bid:{' '}
                      <strong className="text-turf-400">
                        {formatPrice(myFranchise.maxSafeBidLakhs)}
                      </strong>
                    </span>
                    <span>
                      Slots: <strong className="text-slate-200">{myFranchise.squadCount}/{room.settings.maxSquad}</strong>
                    </span>
                  </>
                )}
              </div>
              {disabledReason && (
                <span className="font-medium text-gold-300/90">{disabledReason}</span>
              )}
            </div>
          </div>
        )}
      </div>
    </section>
  );
}

function StatTile({ label, value }: { label: string; value: string }) {
  return (
    <div className="rounded-lg border border-white/[0.07] bg-white/[0.03] px-2 py-1.5 text-center">
      <div className="text-[9px] font-bold uppercase tracking-widest text-slate-500">{label}</div>
      <div className="font-broadcast text-xl font-bold leading-tight text-white tabular-nums mt-0.5">
        {value}
      </div>
    </div>
  );
}
