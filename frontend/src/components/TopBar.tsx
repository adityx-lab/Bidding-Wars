import { useState } from 'react';
import {
  Check,
  Copy,
  Gavel,
  LogOut,
  Volume2,
  VolumeX,
  Wifi,
  WifiOff,
} from 'lucide-react';
import type { RoomStateDTO } from '@shared/types';
import { FranchiseCrest } from './FranchiseCrest';

interface TopBarProps {
  room: RoomStateDTO | null;
  myFranchiseCode: string | null;
  connected: boolean;
  muted: boolean;
  onToggleMute: () => void;
  onLeave?: () => void;
}

export function TopBar({
  room,
  myFranchiseCode,
  connected,
  muted,
  onToggleMute,
  onLeave,
}: TopBarProps) {
  const [copied, setCopied] = useState(false);

  const handleCopyCode = async () => {
    if (!room) return;
    try {
      await navigator.clipboard.writeText(room.code);
      setCopied(true);
      setTimeout(() => setCopied(false), 1800);
    } catch {
      // Fallback ignored
    }
  };

  return (
    <header className="sticky top-0 z-40 h-14 border-b border-white/[0.08] bg-stadium-950/90 backdrop-blur-md">
      <div className="mx-auto flex h-full max-w-[1600px] items-center justify-between gap-3 px-3 sm:px-5">
        {/* Brand */}
        <div className="flex items-center gap-3 min-w-0">
          <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-gold-500 text-stadium-950 shadow-sm">
            <Gavel className="h-4 w-4 stroke-[2.5]" />
          </div>
          <div className="flex items-baseline gap-2.5 min-w-0">
            <span className="font-broadcast text-xl sm:text-2xl font-extrabold tracking-wider text-white whitespace-nowrap">
              BIDDING WARS
            </span>
            {room && (
              <span className="hidden md:inline text-xs font-medium text-slate-400 truncate max-w-[200px]">
                {room.name}
              </span>
            )}
          </div>
        </div>

        {/* Center room code & status */}
        {room && (
          <div className="flex items-center gap-2 sm:gap-3">
            <button
              id="copy-room-code-btn"
              onClick={handleCopyCode}
              className="group flex items-center gap-1.5 rounded-lg border border-white/10 bg-white/[0.04] px-2.5 py-1 text-xs font-semibold text-slate-200 transition hover:border-gold-500/50 hover:bg-white/[0.07]"
              title="Copy room invite code"
            >
              <span className="text-[10px] uppercase tracking-wider text-slate-400">Code</span>
              <span className="font-mono font-bold tracking-widest text-gold-400">{room.code}</span>
              {copied ? (
                <Check className="h-3.5 w-3.5 text-turf-400" />
              ) : (
                <Copy className="h-3.5 w-3.5 text-slate-400 group-hover:text-white" />
              )}
            </button>

            <div className="hidden sm:flex items-center gap-1.5 rounded-lg border border-white/[0.08] bg-white/[0.03] px-2.5 py-1 text-[11px] font-semibold uppercase tracking-wider">
              <span
                className={`h-2 w-2 rounded-full ${
                  room.status === 'LIVE' || room.status === 'RTM'
                    ? 'bg-turf-400 animate-pulse'
                    : room.status === 'PAUSED'
                      ? 'bg-gold-400'
                      : 'bg-slate-400'
                }`}
              />
              <span className="text-slate-300">
                {room.status === 'RTM' ? 'RTM LIVE' : room.status.replace('_', ' ')}
              </span>
            </div>

            {room.currentRound > 1 && (
              <span className="hidden lg:inline rounded-md bg-gold-500/15 border border-gold-500/30 px-2 py-0.5 text-[10px] font-bold uppercase tracking-wider text-gold-300">
                Round {room.currentRound}
              </span>
            )}
          </div>
        )}

        {/* Right Controls */}
        <div className="flex items-center gap-2">
          {myFranchiseCode && (
            <div className="hidden sm:flex items-center gap-2 rounded-lg border border-white/[0.08] bg-white/[0.03] pl-1.5 pr-2.5 py-1">
              <FranchiseCrest code={myFranchiseCode} size="xs" />
              <span className="font-broadcast text-sm font-bold tracking-wider text-white">
                {myFranchiseCode}
              </span>
            </div>
          )}

          <div
            className="flex h-8 w-8 items-center justify-center rounded-lg border border-white/[0.08] bg-white/[0.03]"
            title={connected ? 'Real-time connected' : 'Reconnecting...'}
          >
            {connected ? (
              <Wifi className="h-3.5 w-3.5 text-turf-400" />
            ) : (
              <WifiOff className="h-3.5 w-3.5 text-red-400 animate-pulse" />
            )}
          </div>

          <button
            id="toggle-sound-btn"
            onClick={onToggleMute}
            className="flex h-8 w-8 items-center justify-center rounded-lg border border-white/[0.08] bg-white/[0.03] text-slate-300 transition hover:bg-white/[0.08] hover:text-white"
            title={muted ? 'Unmute auction audio' : 'Mute auction audio'}
          >
            {muted ? <VolumeX className="h-4 w-4 text-slate-500" /> : <Volume2 className="h-4 w-4" />}
          </button>

          {onLeave && (
            <button
              id="leave-room-btn"
              onClick={onLeave}
              className="flex h-8 items-center gap-1.5 rounded-lg border border-white/[0.08] bg-white/[0.03] px-2.5 text-xs font-semibold text-slate-300 transition hover:border-red-500/40 hover:bg-red-500/10 hover:text-red-300"
              title="Leave room"
            >
              <LogOut className="h-3.5 w-3.5" />
              <span className="hidden md:inline">Leave</span>
            </button>
          )}
        </div>
      </div>
    </header>
  );
}
