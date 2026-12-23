import { useState } from 'react';
import {
  ROLE_LABELS,
  countryFlag,
  formatPrice,
  formatPriceCompact,
  selectBestPlayingXI,
} from '@shared/constants';
import type { FranchiseDTO, PlayerDTO, PlayerRole, RoomSettings } from '@shared/types';
import { FranchiseCrest } from './FranchiseCrest';
import { Plane, Star } from 'lucide-react';

interface SquadInspectorProps {
  franchise: FranchiseDTO;
  settings: RoomSettings;
  onSelectPlayer?: (player: PlayerDTO) => void;
}

const ROLE_ORDER: PlayerRole[] = ['WK', 'BAT', 'AR', 'BOWL'];

export function SquadInspector({ franchise, settings, onSelectPlayer }: SquadInspectorProps) {
  const [viewMode, setViewMode] = useState<'ALL' | 'XI'>('ALL');
  const spendPct = Math.min(100, Math.round((franchise.totalSpentLakhs / settings.purseLakhs) * 100));
  const bestXI = selectBestPlayingXI(franchise.squad);

  return (
    <div className="flex flex-col gap-3">
      {/* Header summary */}
      <div className="flex items-center gap-3 rounded-xl border border-white/[0.07] bg-white/[0.03] p-3">
        <FranchiseCrest code={franchise.code} size="lg" />
        <div className="min-w-0 flex-1">
          <div className="flex items-center justify-between gap-2">
            <h3 className="font-broadcast text-xl font-bold uppercase tracking-wide text-white truncate">
              {franchise.name}
            </h3>
            {franchise.isBot && (
              <span className="rounded bg-white/10 px-1.5 py-0.5 text-[10px] font-bold uppercase text-slate-300">
                AI
              </span>
            )}
          </div>
          <p className="text-xs text-slate-400 truncate">{franchise.ownerName}</p>
          <div className="mt-2 h-1.5 w-full overflow-hidden rounded-full bg-white/10">
            <div
              className="h-full rounded-full transition-all duration-300"
              style={{
                width: `${spendPct}%`,
                backgroundColor:
                  franchise.primaryColor === '#3A225D' || franchise.primaryColor === '#1B2133'
                    ? franchise.secondaryColor
                    : franchise.primaryColor,
              }}
            />
          </div>
          <div className="mt-1.5 flex items-center justify-between text-[11px] tabular-nums">
            <span className="text-slate-400">
              Spent <strong className="text-slate-200">{formatPrice(franchise.totalSpentLakhs)}</strong>
            </span>
            <span className="text-gold-400 font-bold">
              {formatPrice(franchise.purseLeftLakhs)} left
            </span>
          </div>
        </div>
      </div>

      {/* Role & Slot Pills */}
      <div className="grid grid-cols-5 gap-1.5 text-center">
        <MiniStat label="SQUAD" value={`${franchise.squadCount}/${settings.maxSquad}`} />
        <MiniStat label="OS" value={`${franchise.overseasCount}/${settings.maxOverseas}`} />
        <MiniStat label="BAT" value={String(franchise.roleCounts.BAT)} />
        <MiniStat label="AR/WK" value={`${franchise.roleCounts.AR}/${franchise.roleCounts.WK}`} />
        <MiniStat label="BOWL" value={String(franchise.roleCounts.BOWL)} />
      </div>

      {/* Mode toggle */}
      {franchise.squad.length > 0 && (
        <div className="flex rounded-lg border border-white/[0.07] bg-stadium-950/60 p-0.5 text-xs font-semibold">
          <button
            onClick={() => setViewMode('ALL')}
            className={`flex-1 rounded-md py-1.5 transition ${
              viewMode === 'ALL' ? 'bg-white/10 text-white' : 'text-slate-400 hover:text-slate-200'
            }`}
          >
            Full Squad ({franchise.squadCount})
          </button>
          <button
            onClick={() => setViewMode('XI')}
            className={`flex-1 rounded-md py-1.5 transition ${
              viewMode === 'XI' ? 'bg-gold-500/20 text-gold-300' : 'text-slate-400 hover:text-slate-200'
            }`}
          >
            Best XI ({Math.min(11, bestXI.length)})
          </button>
        </div>
      )}

      {/* Player List */}
      {franchise.squad.length === 0 ? (
        <div className="rounded-xl border border-dashed border-white/10 py-8 text-center text-xs text-slate-500">
          No players acquired yet.
        </div>
      ) : viewMode === 'XI' ? (
        <div className="space-y-1.5">
          {bestXI.map((item, idx) => (
            <button
              key={item.lotId}
              onClick={() => onSelectPlayer?.(item.player)}
              className="flex w-full items-center justify-between gap-2 rounded-lg border border-white/[0.06] bg-white/[0.025] px-2.5 py-2 text-left transition hover:bg-white/[0.06]"
            >
              <div className="flex items-center gap-2 min-w-0">
                <span className="w-5 text-center font-broadcast text-sm font-bold text-slate-500 tabular-nums">
                  {idx + 1}
                </span>
                <div className="min-w-0">
                  <div className="flex items-center gap-1.5 text-xs font-semibold text-white truncate">
                    <span className="truncate">{item.player.name}</span>
                    {item.player.isOverseas && <Plane className="h-3 w-3 shrink-0 text-sky-400" />}
                    {item.soldViaRtm && (
                      <span className="rounded bg-gold-500/20 px-1 text-[9px] font-bold text-gold-300">RTM</span>
                    )}
                  </div>
                  <div className="text-[10px] text-slate-400">
                    {countryFlag(item.player.countryCode)} {item.player.role} · OVR {item.player.overallRating}
                  </div>
                </div>
              </div>
              <span className="text-xs font-bold text-gold-400 tabular-nums shrink-0">
                {formatPriceCompact(item.boughtForLakhs)}
              </span>
            </button>
          ))}
        </div>
      ) : (
        <div className="space-y-3">
          {ROLE_ORDER.map((role) => {
            const group = franchise.squad.filter((s) => s.player.role === role);
            if (group.length === 0) return null;
            return (
              <div key={role}>
                <div className="mb-1 flex items-center justify-between px-1">
                  <span className="text-[10px] font-bold uppercase tracking-wider text-slate-500">
                    {ROLE_LABELS[role]}s ({group.length})
                  </span>
                </div>
                <div className="space-y-1">
                  {group.map((item) => (
                    <button
                      key={item.lotId}
                      onClick={() => onSelectPlayer?.(item.player)}
                      className="flex w-full items-center justify-between gap-2 rounded-lg border border-white/[0.06] bg-white/[0.025] px-2.5 py-1.5 text-left transition hover:bg-white/[0.06]"
                    >
                      <div className="flex items-center gap-2 min-w-0">
                        <span className="text-xs">{countryFlag(item.player.countryCode)}</span>
                        <div className="min-w-0">
                          <div className="flex items-center gap-1.5 text-xs font-semibold text-white truncate">
                            <span className="truncate">{item.player.name}</span>
                            {item.player.isOverseas && <Plane className="h-3 w-3 shrink-0 text-sky-400" />}
                            {item.soldViaRtm && (
                              <Star className="h-3 w-3 shrink-0 text-gold-400" />
                            )}
                          </div>
                          <div className="text-[10px] text-slate-500 tabular-nums">
                            OVR {item.player.overallRating} · {item.player.isCapped ? 'Capped' : 'Uncapped'}
                          </div>
                        </div>
                      </div>
                      <span className="text-xs font-bold text-slate-200 tabular-nums shrink-0">
                        {formatPriceCompact(item.boughtForLakhs)}
                      </span>
                    </button>
                  ))}
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}

function MiniStat({ label, value }: { label: string; value: string }) {
  return (
    <div className="rounded-lg border border-white/[0.06] bg-white/[0.02] py-1.5">
      <div className="text-[9px] font-bold uppercase tracking-wider text-slate-500">{label}</div>
      <div className="font-broadcast text-base font-bold text-white tabular-nums leading-tight">{value}</div>
    </div>
  );
}
