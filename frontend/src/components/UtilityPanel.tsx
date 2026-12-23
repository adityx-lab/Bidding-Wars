import { useEffect, useRef, useState } from 'react';
import {
  History,
  MessageSquare,
  Search,
  Send,
  Shield,
  Users,
} from 'lucide-react';
import {
  AUCTION_SETS,
  countryFlag,
  formatPriceCompact,
} from '@shared/constants';
import type { AuctionLotDTO, PlayerDTO, RoomStateDTO } from '@shared/types';
import { SquadInspector } from './SquadInspector';
import { FranchiseCrest } from './FranchiseCrest';

export type UtilityTab = 'HISTORY' | 'POOL' | 'SQUAD' | 'CHAT';

interface UtilityPanelProps {
  room: RoomStateDTO;
  activeTab: UtilityTab;
  onTabChange: (tab: UtilityTab) => void;
  selectedFranchiseId: string;
  onSelectFranchise: (id: string) => void;
  onSendChat: (msg: string) => void;
  onInspectPlayer: (player: PlayerDTO, lot?: AuctionLotDTO | null) => void;
}

export function UtilityPanel({
  room,
  activeTab,
  onTabChange,
  selectedFranchiseId,
  onSelectFranchise,
  onSendChat,
  onInspectPlayer,
}: UtilityPanelProps) {
  const [poolSearch, setPoolSearch] = useState('');
  const [poolStatusFilter, setPoolStatusFilter] = useState<'ALL' | 'UPCOMING' | 'SOLD' | 'UNSOLD'>('ALL');
  const [poolSetFilter, setPoolSetFilter] = useState<string>('ALL');
  const [chatInput, setChatInput] = useState('');
  const chatEndRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (activeTab === 'CHAT') {
      chatEndRef.current?.scrollIntoView({ behavior: 'smooth' });
    }
  }, [room.chat.length, activeTab]);

  const completedLots = room.lots
    .filter((l) => l.status === 'SOLD' || l.status === 'UNSOLD')
    .sort((a, b) => (b.soldAt ?? '').localeCompare(a.soldAt ?? ''));

  const filteredPool = room.lots.filter((l) => {
    if (poolStatusFilter !== 'ALL' && l.status !== poolStatusFilter) return false;
    if (poolSetFilter !== 'ALL' && l.player.auctionSet !== poolSetFilter) return false;
    if (
      poolSearch.trim() &&
      !l.player.name.toLowerCase().includes(poolSearch.trim().toLowerCase()) &&
      !l.player.country.toLowerCase().includes(poolSearch.trim().toLowerCase())
    ) {
      return false;
    }
    return true;
  });

  const selectedFranchise =
    room.franchises.find((f) => f.id === selectedFranchiseId) ?? room.franchises[0];

  const handleChatSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!chatInput.trim()) return;
    onSendChat(chatInput);
    setChatInput('');
  };

  return (
    <aside className="surface-panel flex flex-col rounded-2xl overflow-hidden lg:h-[calc(100vh-5.25rem)]">
      {/* Tabs */}
      <div className="grid grid-cols-4 border-b border-white/[0.07] bg-stadium-950/50 text-[11px] font-bold uppercase tracking-wider">
        <TabBtn
          active={activeTab === 'HISTORY'}
          onClick={() => onTabChange('HISTORY')}
          icon={History}
          label="Log"
        />
        <TabBtn
          active={activeTab === 'POOL'}
          onClick={() => onTabChange('POOL')}
          icon={Users}
          label="Pool"
        />
        <TabBtn
          active={activeTab === 'SQUAD'}
          onClick={() => onTabChange('SQUAD')}
          icon={Shield}
          label="Squad"
        />
        <TabBtn
          active={activeTab === 'CHAT'}
          onClick={() => onTabChange('CHAT')}
          icon={MessageSquare}
          label="Chat"
        />
      </div>

      {/* Tab Content */}
      <div className="flex-1 overflow-y-auto p-3">
        {/* === LIVE BID TAPE + HISTORY === */}
        {activeTab === 'HISTORY' && (
          <div className="space-y-4">
            {room.currentBids.length > 0 && (
              <div>
                <div className="mb-1.5 text-[10px] font-bold uppercase tracking-widest text-gold-400">
                  Live Bid Tape
                </div>
                <div className="space-y-1">
                  {[...room.currentBids].reverse().slice(0, 6).map((b, i) => (
                    <div
                      key={b.id}
                      className={`flex items-center justify-between rounded-lg border px-2.5 py-1.5 text-xs ${
                        i === 0
                          ? 'border-gold-500/40 bg-gold-500/10'
                          : 'border-white/[0.05] bg-white/[0.02]'
                      }`}
                    >
                      <div className="flex items-center gap-2">
                        <FranchiseCrest code={b.franchiseCode} size="xs" />
                        <span className="font-bold text-white">{b.franchiseCode}</span>
                        {b.type === 'JUMP' && (
                          <span className="rounded bg-gold-500/20 px-1 text-[9px] font-bold text-gold-300">
                            JUMP
                          </span>
                        )}
                      </div>
                      <span className="font-broadcast text-base font-bold text-gold-300 tabular-nums">
                        {formatPriceCompact(b.amountLakhs)}
                      </span>
                    </div>
                  ))}
                </div>
              </div>
            )}

            <div>
              <div className="mb-1.5 flex items-center justify-between">
                <span className="text-[10px] font-bold uppercase tracking-widest text-slate-400">
                  Completed Lots ({completedLots.length})
                </span>
              </div>

              {completedLots.length === 0 ? (
                <div className="rounded-xl border border-dashed border-white/10 py-8 text-center text-xs text-slate-500">
                  Hammer outcomes will appear here.
                </div>
              ) : (
                <div className="space-y-1.5">
                  {completedLots.map((lot) => (
                    <button
                      key={lot.id}
                      onClick={() => onInspectPlayer(lot.player, lot)}
                      className="flex w-full items-center justify-between gap-2 rounded-lg border border-white/[0.06] bg-white/[0.025] px-2.5 py-2 text-left transition hover:bg-white/[0.06]"
                    >
                      <div className="min-w-0">
                        <div className="flex items-center gap-1.5 text-xs font-semibold text-white truncate">
                          <span>{countryFlag(lot.player.countryCode)}</span>
                          <span className="truncate">{lot.player.name}</span>
                          {lot.soldViaRtm && (
                            <span className="rounded bg-gold-500/20 px-1 text-[9px] font-bold text-gold-300">
                              RTM
                            </span>
                          )}
                        </div>
                        <div className="text-[10px] text-slate-400">
                          {lot.player.role} · {lot.player.auctionSet}
                          {lot.winningFranchiseCode ? ` · ${lot.winningFranchiseCode}` : ''}
                        </div>
                      </div>
                      {lot.status === 'SOLD' ? (
                        <span className="shrink-0 rounded-md bg-turf-500/15 px-2 py-0.5 font-broadcast text-sm font-bold text-turf-300 tabular-nums">
                          {formatPriceCompact(lot.currentBidLakhs)}
                        </span>
                      ) : (
                        <span className="shrink-0 rounded-md bg-red-500/15 px-2 py-0.5 text-[10px] font-bold text-red-300">
                          UNSOLD
                        </span>
                      )}
                    </button>
                  ))}
                </div>
              )}
            </div>
          </div>
        )}

        {/* === PLAYER POOL === */}
        {activeTab === 'POOL' && (
          <div className="flex flex-col gap-2.5">
            <div className="relative">
              <Search className="pointer-events-none absolute left-2.5 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-slate-500" />
              <input
                type="text"
                value={poolSearch}
                onChange={(e) => setPoolSearch(e.target.value)}
                placeholder="Search player or country..."
                className="w-full rounded-lg border border-white/10 bg-stadium-950/70 py-1.5 pl-8 pr-3 text-xs text-white placeholder:text-slate-500 focus:border-gold-500/60"
              />
            </div>

            <div className="flex gap-1.5">
              <select
                value={poolStatusFilter}
                onChange={(e) => setPoolStatusFilter(e.target.value as typeof poolStatusFilter)}
                className="flex-1 rounded-lg border border-white/10 bg-stadium-950/70 px-2 py-1 text-[11px] text-slate-200"
              >
                <option value="ALL">All Status</option>
                <option value="UPCOMING">Upcoming ({room.stats.upcomingCount})</option>
                <option value="SOLD">Sold ({room.stats.soldCount})</option>
                <option value="UNSOLD">Unsold ({room.stats.unsoldCount})</option>
              </select>
              <select
                value={poolSetFilter}
                onChange={(e) => setPoolSetFilter(e.target.value)}
                className="flex-1 rounded-lg border border-white/10 bg-stadium-950/70 px-2 py-1 text-[11px] text-slate-200"
              >
                <option value="ALL">All Sets</option>
                {AUCTION_SETS.map((s) => (
                  <option key={s.code} value={s.code}>
                    {s.code} · {s.shortLabel}
                  </option>
                ))}
              </select>
            </div>

            <div className="space-y-1">
              {filteredPool.map((lot) => (
                <button
                  key={lot.id}
                  onClick={() => onInspectPlayer(lot.player, lot)}
                  className={`flex w-full items-center justify-between gap-2 rounded-lg border px-2.5 py-1.5 text-left transition hover:bg-white/[0.06] ${
                    lot.status === 'ACTIVE'
                      ? 'border-gold-500/50 bg-gold-500/10'
                      : 'border-white/[0.05] bg-white/[0.02]'
                  }`}
                >
                  <div className="min-w-0">
                    <div className="flex items-center gap-1.5 text-xs font-semibold text-white truncate">
                      <span>{countryFlag(lot.player.countryCode)}</span>
                      <span className="truncate">{lot.player.name}</span>
                    </div>
                    <div className="text-[10px] text-slate-400 tabular-nums">
                      {lot.player.auctionSet} · {lot.player.role} · OVR {lot.player.overallRating} · Base{' '}
                      {formatPriceCompact(lot.player.basePriceLakhs)}
                    </div>
                  </div>
                  <span
                    className={`shrink-0 rounded px-1.5 py-0.5 text-[10px] font-bold uppercase ${
                      lot.status === 'ACTIVE'
                        ? 'bg-gold-500/20 text-gold-300'
                        : lot.status === 'SOLD'
                          ? 'bg-turf-500/15 text-turf-300'
                          : lot.status === 'UNSOLD'
                            ? 'bg-red-500/15 text-red-300'
                            : 'bg-white/[0.06] text-slate-400'
                    }`}
                  >
                    {lot.status === 'SOLD' && lot.winningFranchiseCode
                      ? `${lot.winningFranchiseCode}`
                      : lot.status === 'UPCOMING'
                        ? 'NEXT'
                        : lot.status}
                  </span>
                </button>
              ))}
            </div>
          </div>
        )}

        {/* === SQUAD INSPECTOR === */}
        {activeTab === 'SQUAD' && selectedFranchise && (
          <div className="space-y-3">
            <select
              value={selectedFranchise.id}
              onChange={(e) => onSelectFranchise(e.target.value)}
              className="w-full rounded-lg border border-white/10 bg-stadium-950/70 px-2.5 py-2 text-xs font-semibold text-white"
            >
              {room.franchises.map((f) => (
                <option key={f.id} value={f.id}>
                  {f.code} — {f.name} ({f.squadCount}/{room.settings.maxSquad})
                </option>
              ))}
            </select>
            <SquadInspector
              franchise={selectedFranchise}
              settings={room.settings}
              onSelectPlayer={(p) => onInspectPlayer(p, null)}
            />
          </div>
        )}

        {/* === LIVE CHAT & COMMENTARY === */}
        {activeTab === 'CHAT' && (
          <div className="flex h-full flex-col justify-between gap-2">
            <div className="flex-1 space-y-2 overflow-y-auto pr-1">
              {room.chat.map((msg) => (
                <div
                  key={msg.id}
                  className={`rounded-lg px-2.5 py-1.5 text-xs ${
                    msg.isSystem
                      ? 'border border-gold-500/15 bg-gold-500/[0.06] text-gold-200/95'
                      : 'border border-white/[0.05] bg-white/[0.03] text-slate-200'
                  }`}
                >
                  {!msg.isSystem && (
                    <div className="mb-0.5 flex items-center gap-1.5 text-[10px]">
                      {msg.franchiseCode && (
                        <span className="font-broadcast font-bold tracking-wider text-gold-400">
                          {msg.franchiseCode}
                        </span>
                      )}
                      <span className="font-semibold text-slate-400">{msg.senderName}</span>
                    </div>
                  )}
                  <p className="leading-snug break-words">{msg.message}</p>
                </div>
              ))}
              <div ref={chatEndRef} />
            </div>

            <form onSubmit={handleChatSubmit} className="flex gap-1.5 pt-1 border-t border-white/[0.07]">
              <input
                type="text"
                value={chatInput}
                onChange={(e) => setChatInput(e.target.value)}
                placeholder="Trash talk or call a bluff..."
                maxLength={240}
                className="flex-1 rounded-lg border border-white/10 bg-stadium-950/75 px-2.5 py-2 text-xs text-white placeholder:text-slate-500"
              />
              <button
                type="submit"
                className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-gold-500 text-stadium-950 hover:bg-gold-400 transition"
                aria-label="Send message"
              >
                <Send className="h-3.5 w-3.5" />
              </button>
            </form>
          </div>
        )}
      </div>
    </aside>
  );
}

function TabBtn({
  active,
  onClick,
  icon: Icon,
  label,
}: {
  active: boolean;
  onClick: () => void;
  icon: React.ComponentType<{ className?: string }>;
  label: string;
}) {
  return (
    <button
      onClick={onClick}
      className={`flex flex-col items-center justify-center gap-1 py-2.5 transition border-b-2 ${
        active
          ? 'border-gold-400 bg-white/[0.04] text-gold-300'
          : 'border-transparent text-slate-400 hover:bg-white/[0.02] hover:text-slate-200'
      }`}
    >
      <Icon className="h-3.5 w-3.5" />
      <span className="leading-none">{label}</span>
    </button>
  );
}
