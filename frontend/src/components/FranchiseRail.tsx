import { Bot, Crown, Plane, ShieldCheck } from 'lucide-react';
import { formatPriceCompact } from '@shared/constants';
import type { FranchiseDTO, RoomSettings } from '@shared/types';
import { FranchiseCrest } from './FranchiseCrest';

interface FranchiseRailProps {
  franchises: FranchiseDTO[];
  settings: RoomSettings;
  myFranchiseId: string | null;
  highestBidderId: string | null;
  passedFranchiseIds: string[];
  selectedFranchiseId: string;
  onSelectFranchise: (id: string) => void;
}

export function FranchiseRail({
  franchises,
  settings,
  myFranchiseId,
  highestBidderId,
  passedFranchiseIds,
  selectedFranchiseId,
  onSelectFranchise,
}: FranchiseRailProps) {
  return (
    <aside className="surface-panel flex flex-col rounded-2xl overflow-hidden lg:h-[calc(100vh-5.25rem)]">
      <div className="flex items-center justify-between border-b border-white/[0.07] px-3.5 py-2.5">
        <span className="font-broadcast text-base font-bold uppercase tracking-wider text-slate-200">
          Franchises ({franchises.length})
        </span>
        <span className="text-[10px] font-semibold uppercase tracking-wider text-slate-500">
          Purse · Squad
        </span>
      </div>

      <div className="flex-1 overflow-y-auto p-2 space-y-1.5">
        {franchises.map((f) => {
          const isMe = f.id === myFranchiseId;
          const isLeading = f.id === highestBidderId;
          const isPassed = passedFranchiseIds.includes(f.id);
          const isSelected = f.id === selectedFranchiseId;
          const pctLeft = Math.max(0, Math.min(100, (f.purseLeftLakhs / settings.purseLakhs) * 100));

          return (
            <button
              key={f.id}
              onClick={() => onSelectFranchise(f.id)}
              className={`group relative flex w-full flex-col gap-1.5 rounded-xl border p-2.5 text-left transition ${
                isLeading
                  ? 'border-gold-400/70 bg-gold-500/12 shadow-[0_0_20px_-8px_rgba(245,158,11,0.5)]'
                  : isSelected
                    ? 'border-white/20 bg-white/[0.07]'
                    : 'border-white/[0.05] bg-white/[0.02] hover:border-white/15 hover:bg-white/[0.05]'
              } ${isPassed && !isLeading ? 'opacity-55' : ''}`}
            >
              <div className="flex items-center justify-between gap-2">
                <div className="flex items-center gap-2 min-w-0">
                  <div className="relative">
                    <FranchiseCrest code={f.code} size="sm" />
                    <span
                      className={`absolute -bottom-0.5 -right-0.5 h-2.5 w-2.5 rounded-full border-2 border-stadium-900 ${
                        f.isConnected ? 'bg-turf-400' : 'bg-red-400'
                      }`}
                    />
                  </div>
                  <div className="min-w-0">
                    <div className="flex items-center gap-1">
                      <span className="font-broadcast text-base font-bold leading-none tracking-wide text-white">
                        {f.code}
                      </span>
                      {isMe && (
                        <span className="rounded bg-gold-500/20 px-1 py-0.5 text-[8px] font-bold uppercase text-gold-300 leading-none">
                          YOU
                        </span>
                      )}
                      {f.isHost && <Crown className="h-3 w-3 text-gold-400" />}
                      {f.isBot && <Bot className="h-3 w-3 text-slate-400" />}
                    </div>
                    <div className="text-[10px] text-slate-400 truncate max-w-[100px] mt-0.5">
                      {isLeading ? (
                        <span className="font-bold text-gold-300">LEADING BID</span>
                      ) : isPassed ? (
                        <span className="text-slate-500">Passed</span>
                      ) : (
                        f.ownerName
                      )}
                    </div>
                  </div>
                </div>

                <div className="text-right shrink-0">
                  <div
                    className={`font-broadcast text-lg font-extrabold leading-none tabular-nums ${
                      isLeading ? 'text-gold-300' : 'text-white'
                    }`}
                  >
                    {formatPriceCompact(f.purseLeftLakhs)}
                  </div>
                  <div className="mt-1 flex items-center justify-end gap-1.5 text-[10px] text-slate-400 tabular-nums">
                    <span>
                      {f.squadCount}/{settings.maxSquad}
                    </span>
                    <span className="inline-flex items-center gap-0.5 text-sky-400/90">
                      <Plane className="h-2.5 w-2.5" />
                      {f.overseasCount}
                    </span>
                    {settings.rtmEnabled && f.rtmCardsLeft > 0 && (
                      <span
                        className="inline-flex items-center gap-0.5 text-gold-400"
                        title={`${f.rtmCardsLeft} RTM card(s) left`}
                      >
                        <ShieldCheck className="h-2.5 w-2.5" />
                        {f.rtmCardsLeft}
                      </span>
                    )}
                  </div>
                </div>
              </div>

              {/* Tiny purse bar */}
              <div className="h-1 w-full overflow-hidden rounded-full bg-white/[0.06]">
                <div
                  className="h-full rounded-full transition-all duration-300"
                  style={{
                    width: `${pctLeft}%`,
                    backgroundColor: isLeading
                      ? '#FBBF24'
                      : f.primaryColor === '#3A225D' || f.primaryColor === '#1B2133'
                        ? f.secondaryColor
                        : f.primaryColor,
                  }}
                />
              </div>
            </button>
          );
        })}
      </div>
    </aside>
  );
}
