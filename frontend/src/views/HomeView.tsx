import { useEffect, useState } from 'react';
import {
  ArrowRight,
  Bot,
  Gavel,
  RefreshCw,
  ShieldCheck,
  Users,
  Zap,
} from 'lucide-react';
import {
  FRANCHISE_PRESETS,
  formatPriceCompact,
} from '@shared/constants';
import type {
  AuthResponseDTO,
  PoolMode,
  RoomSummaryDTO,
} from '@shared/types';
import { createRoom, fetchPublicRooms, joinRoom } from '../lib/api';
import { FranchiseCrest } from '../components/FranchiseCrest';

interface HomeViewProps {
  onAuthenticated: (auth: AuthResponseDTO, ownerName: string) => void;
}

export function HomeView({ onAuthenticated }: HomeViewProps) {
  const [mode, setMode] = useState<'CREATE' | 'JOIN'>('CREATE');
  const [publicRooms, setPublicRooms] = useState<RoomSummaryDTO[]>([]);
  const [loadingRooms, setLoadingRooms] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');

  // Create room form
  const [ownerName, setOwnerName] = useState('');
  const [roomName, setRoomName] = useState('IPL Mega Auction 2026');
  const [selectedFranchise, setSelectedFranchise] = useState('MUM');
  const [poolMode, setPoolMode] = useState<PoolMode>('QUICK');
  const [purseLakhs, setPurseLakhs] = useState(10000);
  const [timerSec, setTimerSec] = useState(15);
  const [maxFranchises, setMaxFranchises] = useState(8);
  const [rtmEnabled, setRtmEnabled] = useState(true);
  const [autoFillBots, setAutoFillBots] = useState(true);

  // Join room form
  const [joinCode, setJoinCode] = useState('');

  const loadRooms = async () => {
    setLoadingRooms(true);
    try {
      const list = await fetchPublicRooms();
      setPublicRooms(list);
    } catch {
      // Backend might be warming up
    } finally {
      setLoadingRooms(false);
    }
  };

  useEffect(() => {
    void loadRooms();
  }, []);

  const handleCreate = async (e?: React.FormEvent, quickSolo = false) => {
    e?.preventDefault();
    setError('');
    const displayName = ownerName.trim() || 'Franchise Owner';
    setSubmitting(true);
    try {
      const auth = await createRoom({
        name: quickSolo ? 'Solo vs AI Blitz' : roomName.trim() || 'Mega Auction',
        hostName: displayName,
        franchiseCode: selectedFranchise,
        settings: {
          poolMode: quickSolo ? 'QUICK' : poolMode,
          purseLakhs,
          bidTimerSeconds: quickSolo ? 12 : timerSec,
          maxFranchises: quickSolo ? 6 : maxFranchises,
          rtmEnabled,
          rtmCardsPerTeam: 1,
          minSquad: quickSolo ? 4 : poolMode === 'QUICK' ? 5 : 11,
          maxSquad: quickSolo ? 10 : poolMode === 'QUICK' ? 12 : 18,
          maxOverseas: quickSolo ? 5 : 8,
          isPublic: true,
        },
        autoFillBots: quickSolo ? true : autoFillBots,
        botCount: quickSolo ? 5 : Math.max(1, maxFranchises - 1),
      });
      onAuthenticated(auth, displayName);
    } catch (err) {
      setError((err as Error).message);
    } finally {
      setSubmitting(false);
    }
  };

  const handleJoin = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    const code = joinCode.trim().toUpperCase();
    if (code.length < 4) {
      setError('Enter a valid room invite code.');
      return;
    }
    const displayName = ownerName.trim() || 'Challenger';
    setSubmitting(true);
    try {
      const auth = await joinRoom(code, displayName, selectedFranchise);
      onAuthenticated(auth, displayName);
    } catch (err) {
      setError((err as Error).message);
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="relative min-h-[calc(100vh-3.5rem)] overflow-hidden">
      {/* Floodlit Stadium Backdrop */}
      <div className="pointer-events-none fixed inset-0 z-0">
        <img
          src="/stadium-hero.jpg"
          alt="Floodlit cricket stadium at night"
          className="h-full w-full object-cover object-center opacity-40"
        />
        <div className="absolute inset-0 bg-gradient-to-b from-stadium-950/90 via-stadium-950/75 to-stadium-950" />
        <div className="absolute inset-0 bg-gradient-to-r from-stadium-950/95 via-stadium-950/60 to-stadium-950/90" />
      </div>

      <main className="relative z-10 mx-auto max-w-6xl px-4 sm:px-6 py-8 lg:py-12">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-10 items-start">
          {/* Left Hero Column */}
          <div className="lg:col-span-6 flex flex-col justify-center lg:pt-8">
            <h1 className="font-broadcast text-6xl sm:text-7xl lg:text-8xl font-extrabold uppercase tracking-wide text-white leading-[0.88]">
              Bidding
              <br />
              <span className="text-gold-400">Wars</span>
            </h1>

            <p className="mt-4 font-broadcast text-2xl sm:text-3xl font-bold uppercase tracking-wider text-slate-200">
              Build Your Squad. Win The War.
            </p>

            <p className="mt-3 max-w-md text-sm sm:text-base leading-relaxed text-slate-300/90">
              Real-time multiplayer IPL-style cricket auction simulator. Outbid rival franchises
              with dynamic increments, manage your purse reserve, drop Right-To-Match cards, and
              assemble the strongest Playing XI.
            </p>

            {/* Quick Solo Shortcut */}
            <div className="mt-7 flex flex-wrap items-center gap-3">
              <button
                id="solo-quick-play-btn"
                disabled={submitting}
                onClick={() => void handleCreate(undefined, true)}
                className="btn-gold flex items-center gap-2.5 rounded-xl px-6 py-3.5 text-sm uppercase tracking-wider"
              >
                <Zap className="h-4 w-4" />
                Solo Quick Play vs 5 AI
              </button>
              <button
                onClick={() => setMode('JOIN')}
                className="flex items-center gap-2 rounded-xl border border-white/15 bg-white/[0.05] px-5 py-3.5 text-sm font-bold text-white backdrop-blur-sm transition hover:bg-white/[0.12]"
              >
                Join With Code
                <ArrowRight className="h-4 w-4" />
              </button>
            </div>

            {/* Key Feature Metrics */}
            <div className="mt-9 grid grid-cols-3 gap-4 border-t border-white/10 pt-6 max-w-md">
              <div>
                <div className="font-broadcast text-3xl font-extrabold text-white tabular-nums">72</div>
                <div className="text-xs text-slate-400">Star Cricketers</div>
              </div>
              <div>
                <div className="font-broadcast text-3xl font-extrabold text-white tabular-nums">10</div>
                <div className="text-xs text-slate-400">Franchises</div>
              </div>
              <div>
                <div className="font-broadcast text-3xl font-extrabold text-gold-400">RTM</div>
                <div className="text-xs text-slate-400">Counter-Raise</div>
              </div>
            </div>
          </div>

          {/* Right Action Panel */}
          <div className="lg:col-span-6 space-y-5">
            <div className="surface-hero rounded-2xl overflow-hidden">
              {/* Switcher */}
              <div className="grid grid-cols-2 border-b border-white/[0.08] bg-stadium-950/60 text-xs font-bold uppercase tracking-wider">
                <button
                  id="tab-create-room"
                  onClick={() => {
                    setMode('CREATE');
                    setError('');
                  }}
                  className={`py-3.5 transition border-b-2 ${
                    mode === 'CREATE'
                      ? 'border-gold-400 bg-white/[0.04] text-gold-300'
                      : 'border-transparent text-slate-400 hover:text-slate-200'
                  }`}
                >
                  Create Auction Room
                </button>
                <button
                  id="tab-join-room"
                  onClick={() => {
                    setMode('JOIN');
                    setError('');
                  }}
                  className={`py-3.5 transition border-b-2 ${
                    mode === 'JOIN'
                      ? 'border-gold-400 bg-white/[0.04] text-gold-300'
                      : 'border-transparent text-slate-400 hover:text-slate-200'
                  }`}
                >
                  Join With Code
                </button>
              </div>

              <form onSubmit={mode === 'CREATE' ? handleCreate : handleJoin} className="p-5 sm:p-6 space-y-4">
                {error && (
                  <div className="rounded-xl border border-red-500/35 bg-red-500/10 px-3.5 py-2.5 text-xs font-semibold text-red-300">
                    {error}
                  </div>
                )}

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
                  <div>
                    <label className="mb-1.5 block text-[11px] font-bold uppercase tracking-wider text-slate-400">
                      Your Name
                    </label>
                    <input
                      id="owner-name-input"
                      type="text"
                      value={ownerName}
                      onChange={(e) => setOwnerName(e.target.value)}
                      placeholder="e.g. Aditya"
                      maxLength={24}
                      className="w-full rounded-xl border border-white/10 bg-stadium-950/80 px-3.5 py-2.5 text-sm text-white placeholder:text-slate-500 focus:border-gold-500/60"
                    />
                  </div>

                  {mode === 'CREATE' ? (
                    <div>
                      <label className="mb-1.5 block text-[11px] font-bold uppercase tracking-wider text-slate-400">
                        Room Name
                      </label>
                      <input
                        id="room-name-input"
                        type="text"
                        value={roomName}
                        onChange={(e) => setRoomName(e.target.value)}
                        placeholder="Weekend Mega Auction"
                        maxLength={48}
                        className="w-full rounded-xl border border-white/10 bg-stadium-950/80 px-3.5 py-2.5 text-sm text-white placeholder:text-slate-500 focus:border-gold-500/60"
                      />
                    </div>
                  ) : (
                    <div>
                      <label className="mb-1.5 block text-[11px] font-bold uppercase tracking-wider text-slate-400">
                        Room Invite Code
                      </label>
                      <input
                        id="join-code-input"
                        type="text"
                        value={joinCode}
                        onChange={(e) => setJoinCode(e.target.value.toUpperCase())}
                        placeholder="ABC123"
                        maxLength={6}
                        className="w-full rounded-xl border border-white/10 bg-stadium-950/80 px-3.5 py-2.5 font-mono text-sm font-bold uppercase tracking-[0.22em] text-gold-300 placeholder:text-slate-600 focus:border-gold-500/60"
                      />
                    </div>
                  )}
                </div>

                {/* Franchise Picker */}
                <div>
                  <label className="mb-1.5 block text-[11px] font-bold uppercase tracking-wider text-slate-400">
                    Choose Your Franchise
                  </label>
                  <div className="grid grid-cols-5 gap-1.5">
                    {FRANCHISE_PRESETS.map((f) => {
                      const active = selectedFranchise === f.code;
                      return (
                        <button
                          type="button"
                          key={f.code}
                          onClick={() => setSelectedFranchise(f.code)}
                          className={`flex flex-col items-center gap-1 rounded-xl border py-2 px-1 transition ${
                            active
                              ? 'border-gold-400 bg-gold-500/15'
                              : 'border-white/[0.07] bg-white/[0.025] hover:border-white/20 hover:bg-white/[0.06]'
                          }`}
                          title={f.name}
                        >
                          <FranchiseCrest code={f.code} size="sm" />
                          <span
                            className={`font-broadcast text-xs font-bold tracking-wider ${
                              active ? 'text-gold-300' : 'text-slate-300'
                            }`}
                          >
                            {f.code}
                          </span>
                        </button>
                      );
                    })}
                  </div>
                </div>

                {/* Create Room Rules */}
                {mode === 'CREATE' && (
                  <div className="space-y-3 rounded-xl border border-white/[0.07] bg-stadium-950/50 p-3.5">
                    <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5">
                      <div>
                        <label className="mb-1 block text-[10px] font-bold uppercase tracking-wider text-slate-500">
                          Pool Mode
                        </label>
                        <select
                          value={poolMode}
                          onChange={(e) => setPoolMode(e.target.value as PoolMode)}
                          className="w-full rounded-lg border border-white/10 bg-stadium-900 px-2 py-1.5 text-xs font-semibold text-white"
                        >
                          <option value="QUICK">Quick (28)</option>
                          <option value="FULL">Mega (72)</option>
                        </select>
                      </div>
                      <div>
                        <label className="mb-1 block text-[10px] font-bold uppercase tracking-wider text-slate-500">
                          Purse
                        </label>
                        <select
                          value={purseLakhs}
                          onChange={(e) => setPurseLakhs(Number(e.target.value))}
                          className="w-full rounded-lg border border-white/10 bg-stadium-900 px-2 py-1.5 text-xs font-semibold text-white"
                        >
                          <option value={6000}>₹60 Cr</option>
                          <option value={8000}>₹80 Cr</option>
                          <option value={10000}>₹100 Cr</option>
                          <option value={12000}>₹120 Cr</option>
                        </select>
                      </div>
                      <div>
                        <label className="mb-1 block text-[10px] font-bold uppercase tracking-wider text-slate-500">
                          Bid Timer
                        </label>
                        <select
                          value={timerSec}
                          onChange={(e) => setTimerSec(Number(e.target.value))}
                          className="w-full rounded-lg border border-white/10 bg-stadium-900 px-2 py-1.5 text-xs font-semibold text-white"
                        >
                          <option value={10}>10 sec</option>
                          <option value={15}>15 sec</option>
                          <option value={20}>20 sec</option>
                          <option value={30}>30 sec</option>
                        </select>
                      </div>
                      <div>
                        <label className="mb-1 block text-[10px] font-bold uppercase tracking-wider text-slate-500">
                          Teams
                        </label>
                        <select
                          value={maxFranchises}
                          onChange={(e) => setMaxFranchises(Number(e.target.value))}
                          className="w-full rounded-lg border border-white/10 bg-stadium-900 px-2 py-1.5 text-xs font-semibold text-white"
                        >
                          <option value={4}>4 Teams</option>
                          <option value={6}>6 Teams</option>
                          <option value={8}>8 Teams</option>
                          <option value={10}>10 Teams</option>
                        </select>
                      </div>
                    </div>

                    <div className="flex flex-wrap items-center gap-4 pt-1">
                      <label className="flex cursor-pointer items-center gap-2 text-xs font-medium text-slate-300">
                        <input
                          type="checkbox"
                          checked={rtmEnabled}
                          onChange={(e) => setRtmEnabled(e.target.checked)}
                          className="h-3.5 w-3.5 rounded accent-amber-500"
                        />
                        <ShieldCheck className="h-3.5 w-3.5 text-gold-400" />
                        Right To Match (RTM)
                      </label>
                      <label className="flex cursor-pointer items-center gap-2 text-xs font-medium text-slate-300">
                        <input
                          type="checkbox"
                          checked={autoFillBots}
                          onChange={(e) => setAutoFillBots(e.target.checked)}
                          className="h-3.5 w-3.5 rounded accent-amber-500"
                        />
                        <Bot className="h-3.5 w-3.5 text-sky-400" />
                        Auto-fill AI Franchises
                      </label>
                    </div>
                  </div>
                )}

                <button
                  id="submit-room-btn"
                  type="submit"
                  disabled={submitting}
                  className="btn-gold flex w-full items-center justify-center gap-2 rounded-xl py-3.5 text-sm font-extrabold uppercase tracking-wider"
                >
                  <Gavel className="h-4 w-4" />
                  {submitting
                    ? 'Entering Arena...'
                    : mode === 'CREATE'
                      ? 'Create Room & Enter Lobby'
                      : 'Join Auction Room'}
                </button>
              </form>
            </div>

            {/* Active Public Rooms */}
            {publicRooms.length > 0 && (
              <div className="surface-panel rounded-2xl p-4">
                <div className="mb-2.5 flex items-center justify-between">
                  <span className="font-broadcast text-base font-bold uppercase tracking-wider text-slate-200">
                    Active Public Rooms
                  </span>
                  <button
                    onClick={() => void loadRooms()}
                    className="flex items-center gap-1 text-[11px] font-semibold text-slate-400 hover:text-white"
                  >
                    <RefreshCw className={`h-3 w-3 ${loadingRooms ? 'animate-spin' : ''}`} />
                    Refresh
                  </button>
                </div>
                <div className="space-y-1.5 max-h-44 overflow-y-auto">
                  {publicRooms.slice(0, 6).map((r) => (
                    <div
                      key={r.id}
                      className="flex items-center justify-between gap-3 rounded-xl border border-white/[0.06] bg-white/[0.025] px-3 py-2"
                    >
                      <div className="min-w-0">
                        <div className="flex items-center gap-2">
                          <span className="truncate text-xs font-bold text-white">{r.name}</span>
                          <span className="font-mono text-[10px] font-bold text-gold-400">
                            {r.code}
                          </span>
                        </div>
                        <div className="flex items-center gap-2 text-[10px] text-slate-400 tabular-nums mt-0.5">
                          <span className="inline-flex items-center gap-1">
                            <Users className="h-2.5 w-2.5" />
                            {r.franchiseCount}/{r.maxFranchises}
                          </span>
                          <span>{formatPriceCompact(r.purseLakhs)}</span>
                          <span>{r.poolMode}</span>
                          <span className={r.status === 'LOBBY' ? 'text-turf-400 font-bold' : 'text-slate-400'}>
                            {r.status}
                          </span>
                        </div>
                      </div>
                      {r.status === 'LOBBY' && r.franchiseCount < r.maxFranchises ? (
                        <button
                          onClick={() => {
                            setMode('JOIN');
                            setJoinCode(r.code);
                          }}
                          className="shrink-0 rounded-lg border border-gold-500/40 bg-gold-500/15 px-3 py-1 text-[11px] font-bold text-gold-300 hover:bg-gold-500/25"
                        >
                          Select
                        </button>
                      ) : (
                        <span className="text-[10px] font-semibold uppercase text-slate-500">
                          {r.status === 'COMPLETED' ? 'Ended' : 'In Play'}
                        </span>
                      )}
                    </div>
                  ))}
                </div>
              </div>
            )}
          </div>
        </div>
      </main>
    </div>
  );
}
