import { X } from 'lucide-react';
import {
  AUCTION_SET_LABELS,
  ROLE_LABELS,
  countryFlag,
  formatPrice,
} from '@shared/constants';
import type { AuctionLotDTO, PlayerDTO } from '@shared/types';
import { PlayerAvatar } from './PlayerAvatar';
import { FranchiseCrest } from './FranchiseCrest';

interface PlayerCardModalProps {
  player: PlayerDTO;
  lot?: AuctionLotDTO | null;
  onClose: () => void;
}

export function PlayerCardModal({ player, lot, onClose }: PlayerCardModalProps) {
  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 p-4 backdrop-blur-sm"
      onClick={onClose}
    >
      <div
        className="surface-hero relative w-full max-w-lg rounded-2xl p-6 animate-fade-up"
        onClick={(e) => e.stopPropagation()}
      >
        <button
          onClick={onClose}
          className="absolute right-4 top-4 flex h-8 w-8 items-center justify-center rounded-lg border border-white/10 bg-white/5 text-slate-300 hover:bg-white/10 hover:text-white"
          aria-label="Close player profile"
        >
          <X className="h-4 w-4" />
        </button>

        <div className="flex flex-col sm:flex-row gap-5 items-center sm:items-start">
          <PlayerAvatar player={player} size="lg" />
          <div className="flex-1 text-center sm:text-left">
            <div className="flex flex-wrap items-center justify-center sm:justify-start gap-2 mb-1.5">
              <span className="rounded-md bg-white/[0.07] px-2 py-0.5 text-[10px] font-bold uppercase tracking-wider text-gold-300">
                {AUCTION_SET_LABELS[player.auctionSet]}
              </span>
              <span className="rounded-md bg-white/[0.05] px-2 py-0.5 text-[10px] font-semibold uppercase tracking-wider text-slate-300">
                {player.isCapped ? 'Capped' : 'Uncapped'}
              </span>
            </div>
            <h2 className="font-broadcast text-4xl font-extrabold uppercase tracking-wide text-white leading-none">
              {player.name}
            </h2>
            <p className="mt-1.5 text-sm text-slate-400">
              {countryFlag(player.countryCode)} {player.country} · {ROLE_LABELS[player.role]} · Age{' '}
              {player.age}
            </p>
            <p className="mt-1 text-xs text-slate-400">
              {player.battingStyle}
              {player.bowlingStyle && player.bowlingStyle !== '—' ? ` · ${player.bowlingStyle}` : ''}
            </p>

            {player.highlight && (
              <p className="mt-3 rounded-lg border border-gold-500/20 bg-gold-500/10 px-3 py-1.5 text-xs font-medium text-gold-200">
                {player.highlight}
              </p>
            )}

            <div className="mt-4 flex flex-wrap items-center justify-center sm:justify-start gap-4 text-xs">
              <div>
                <span className="text-slate-500 block uppercase text-[10px] tracking-wider">Base Price</span>
                <span className="font-bold text-white tabular-nums">{formatPrice(player.basePriceLakhs)}</span>
              </div>
              {player.previousFranchiseCode && (
                <div className="flex items-center gap-1.5">
                  <span className="text-slate-500 uppercase text-[10px] tracking-wider">RTM</span>
                  <FranchiseCrest code={player.previousFranchiseCode} size="xs" />
                  <span className="font-bold text-slate-200">{player.previousFranchiseCode}</span>
                </div>
              )}
              {lot?.status === 'SOLD' && lot.winningFranchiseCode && (
                <div className="flex items-center gap-1.5 rounded-lg bg-turf-500/15 border border-turf-500/30 px-2.5 py-1">
                  <span className="text-turf-300 font-bold">SOLD</span>
                  <span className="text-white font-bold tabular-nums">{formatPrice(lot.currentBidLakhs)}</span>
                  <span className="text-slate-300">→ {lot.winningFranchiseCode}</span>
                </div>
              )}
              {lot?.status === 'UNSOLD' && (
                <span className="rounded-lg bg-red-500/15 border border-red-500/30 px-2.5 py-1 font-bold text-red-300">
                  UNSOLD
                </span>
              )}
            </div>
          </div>
        </div>

        <div className="mt-6 grid grid-cols-3 sm:grid-cols-6 gap-2 border-t border-white/[0.08] pt-4 text-center">
          <StatBox label="MAT" value={String(player.matches)} />
          <StatBox label="RUNS" value={player.runs.toLocaleString()} />
          <StatBox label="SR" value={player.strikeRate ? player.strikeRate.toFixed(1) : '—'} />
          <StatBox label="AVG" value={player.average ? player.average.toFixed(1) : '—'} />
          <StatBox label="WKTS" value={String(player.wickets)} />
          <StatBox label="ECON" value={player.economy ? player.economy.toFixed(1) : '—'} />
        </div>
      </div>
    </div>
  );
}

function StatBox({ label, value }: { label: string; value: string }) {
  return (
    <div className="rounded-lg bg-white/[0.03] border border-white/[0.06] py-2 px-1">
      <div className="text-[10px] font-semibold uppercase tracking-wider text-slate-500">{label}</div>
      <div className="font-broadcast text-xl font-bold text-white tabular-nums mt-0.5">{value}</div>
    </div>
  );
}
