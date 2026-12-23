import { useState } from 'react';
import {
  Bot,
  Check,
  Copy,
  Crown,
  Gavel,
  Plus,
  ShieldCheck,
  Trash2,
} from 'lucide-react';
import {
  BOT_PERSONALITIES,
  FRANCHISE_PRESETS,
  formatPrice,
} from '@shared/constants';
import type { BotPersonality, FranchiseDTO, RoomStateDTO } from '@shared/types';
import { FranchiseCrest } from '../components/FranchiseCrest';

interface LobbyViewProps {
  room: RoomStateDTO;
  myFranchise: FranchiseDTO | null;
  isHost: boolean;
  onAddBot: (personality: BotPersonality) => void;
  onRemoveFranchise: (id: string) => void;
  onToggleReady: (ready: boolean) => void;
  onStartAuction: () => void;
}

export function LobbyView({
  room,
  myFranchise,
  isHost,
  onAddBot,
  onRemoveFranchise,
  onToggleReady,
  onStartAuction,
}: LobbyViewProps) {
  const [botPersonality, setBotPersonality] = useState<BotPersonality>('BALANCED');
  const [copied, setCopied] = useState(false);

  const takenCodes = new Set(room.franchises.map((f) => f.code));
  const availablePresets = FRANCHISE_PRESETS.filter((p) => !takenCodes.has(p.code));
  const emptySlots = Math.max(0, room.settings.maxFranchises - room.franchises.length);
  const canStart = room.franchises.length >= 2;

  const copyCode = async () => {
    try {
      await navigator.clipboard.writeText(room.code);
      setCopied(true);
      setTimeout(() => setCopied(false), 1800);
    } catch {
      // ignore
    }
  };

  return (
    <main className="mx-auto max-w-6xl px-4 sm:px-6 py-5">
      <div className="surface-hero rounded-2xl p-5 sm:p-6">
        {/* Top Lobby Header */}
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 border-b border-white/[0.08] pb-5">
          <div>
            <div className="text-[11px] font-bold uppercase tracking-widest text-gold-400">
              Auction War Room · Lobby
            </div>
            <h1 className="font-broadcast text-3xl sm:text-4xl font-extrabold uppercase tracking-wide text-white mt-0.5 leading-none">
              {room.name}
            </h1>
            <div className="mt-2.5 flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-slate-300 tabular-nums">
              <span>
                Purse: <strong className="text-white">{formatPrice(room.settings.purseLakhs)}</strong>
              </span>
              <span>
                Squad:{' '}
                <strong className="text-white">
                  {room.settings.minSquad}–{room.settings.maxSquad}
                </strong>
              </span>
              <span>
                OS Max: <strong className="text-white">{room.settings.maxOverseas}</strong>
              </span>
              <span>
                Timer: <strong className="text-white">{room.settings.bidTimerSeconds}s</strong>
              </span>
              <span>
                Players: <strong className="text-white">{room.stats.totalLots}</strong> ({room.settings.poolMode})
              </span>
              {room.settings.rtmEnabled && (
                <span className="inline-flex items-center gap-1 text-gold-300 font-semibold">
                  <ShieldCheck className="h-3.5 w-3.5" /> RTM ({room.settings.rtmCardsPerTeam}/team)
                </span>
              )}
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-3 shrink-0">
            {/* Invite Code Card */}
            <div className="flex items-center gap-2.5 rounded-xl border border-gold-500/30 bg-gold-500/10 px-4 py-2">
              <div>
                <div className="text-[9px] font-bold uppercase tracking-widest text-gold-300/80">
                  Invite Code
                </div>
                <div className="font-mono text-xl sm:text-2xl font-extrabold tracking-[0.2em] text-gold-300 leading-tight">
                  {room.code}
                </div>
              </div>
              <button
                onClick={copyCode}
                className="flex h-9 w-9 items-center justify-center rounded-lg border border-gold-500/30 bg-stadium-950/60 text-gold-300 transition hover:bg-stadium-950"
                title="Copy invite code"
              >
                {copied ? <Check className="h-4 w-4 text-turf-400" /> : <Copy className="h-4 w-4" />}
              </button>
            </div>

            {isHost ? (
              <button
                id="start-auction-btn"
                disabled={!canStart}
                onClick={onStartAuction}
                className="btn-gold flex items-center justify-center gap-2 rounded-xl px-6 py-3.5 text-sm font-extrabold uppercase tracking-wider"
              >
                <Gavel className="h-4 w-4" />
                Start Auction
              </button>
            ) : myFranchise ? (
              <button
                onClick={() => onToggleReady(!myFranchise.isReady)}
                className={`rounded-xl border px-5 py-3 text-sm font-bold transition ${
                  myFranchise.isReady
                    ? 'border-turf-500/40 bg-turf-500/15 text-turf-300'
                    : 'border-white/15 bg-white/[0.06] text-white hover:bg-white/[0.12]'
                }`}
              >
                {myFranchise.isReady ? 'Ready ✓' : 'Mark Ready'}
              </button>
            ) : null}
          </div>
        </div>

        {/* Franchise Grid */}
        <div className="mt-5">
          <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
            <h2 className="font-broadcast text-xl font-bold uppercase tracking-wider text-slate-200">
              Franchise Lineup ({room.franchises.length}/{room.settings.maxFranchises})
            </h2>
            {isHost && emptySlots > 0 && (
              <div className="flex items-center gap-2">
                <select
                  value={botPersonality}
                  onChange={(e) => setBotPersonality(e.target.value as BotPersonality)}
                  className="rounded-lg border border-white/10 bg-stadium-950 px-2.5 py-1.5 text-xs text-slate-200"
                >
                  {BOT_PERSONALITIES.map((bp) => (
                    <option key={bp.value} value={bp.value}>
                      {bp.label} AI
                    </option>
                  ))}
                </select>
                <button
                  id="add-bot-btn"
                  onClick={() => onAddBot(botPersonality)}
                  className="flex items-center gap-1.5 rounded-lg border border-white/15 bg-white/[0.06] px-3 py-1.5 text-xs font-bold text-white transition hover:bg-white/[0.12]"
                >
                  <Plus className="h-3.5 w-3.5 text-gold-400" />
                  Add AI Franchise
                </button>
              </div>
            )}
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2.5">
            {room.franchises.map((f) => {
              const isMe = f.id === myFranchise?.id;
              return (
                <div
                  key={f.id}
                  className={`relative flex items-center gap-2.5 rounded-xl border p-3 transition ${
                    isMe
                      ? 'border-gold-400/60 bg-gold-500/10'
                      : 'border-white/[0.08] bg-white/[0.03]'
                  }`}
                >
                  <FranchiseCrest code={f.code} size="md" />
                  <div className="min-w-0 flex-1">
                    <div className="font-broadcast text-base font-extrabold tracking-wide text-white truncate">
                      {f.name}
                    </div>
                    <div className="mt-0.5 flex items-center gap-1 text-[11px] text-slate-400 truncate">
                      {f.isHost && <Crown className="h-3 w-3 shrink-0 text-gold-400" />}
                      {f.isBot && <Bot className="h-3 w-3 shrink-0 text-sky-400" />}
                      <span className="truncate">{f.ownerName}</span>
                    </div>
                    <div className="mt-1 flex items-center gap-1.5 whitespace-nowrap">
                      {f.isReady ? (
                        <span className="rounded bg-turf-500/15 px-1.5 py-0.5 text-[9px] font-bold uppercase text-turf-300">
                          Ready
                        </span>
                      ) : (
                        <span className="rounded bg-white/10 px-1.5 py-0.5 text-[9px] font-bold uppercase text-slate-400">
                          Waiting
                        </span>
                      )}
                      {f.botPersonality && (
                        <span className="text-[9px] text-slate-500 uppercase truncate">
                          {f.botPersonality.replace('_', ' ')}
                        </span>
                      )}
                    </div>
                  </div>
                  {isHost && !f.isHost && (
                    <button
                      onClick={() => onRemoveFranchise(f.id)}
                      className="rounded-lg p-1 text-slate-500 transition hover:bg-red-500/15 hover:text-red-400"
                      title="Remove franchise"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                    </button>
                  )}
                </div>
              );
            })}

            {Array.from({ length: emptySlots }).map((_, idx) => {
              const previewPreset = availablePresets[idx];
              return (
                <div
                  key={`empty-${idx}`}
                  className="flex items-center justify-center rounded-xl border border-dashed border-white/12 bg-white/[0.015] p-3 text-center min-h-[76px]"
                >
                  <div>
                    <div className="text-xs font-semibold text-slate-500">Open Seat</div>
                    {previewPreset && (
                      <div className="text-[10px] text-slate-600 mt-0.5">
                        e.g. {previewPreset.code} available
                      </div>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        </div>

        {/* Status Note */}
        <div className="mt-5 border-t border-white/[0.08] pt-4 text-xs text-slate-400">
          {canStart
            ? 'All set! Press Start Auction to bring the first Marquee player onto the podium.'
            : 'Need at least 2 franchises (invite a friend or add an AI franchise) to start.'}
        </div>
      </div>
    </main>
  );
}
